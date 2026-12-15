
class Plugin extends AppPlugin {
    onLoad() {
        this.statusCache = new Map();
        this.isChecking = false;

        // Initialize existing records and check for overdue tasks.
        this.initializeRecords();

        // Listen for record changes across ALL collections.
        this.events.on("record.updated", (event) => {
            const record = event.getRecord();
            if (record) {
                this.handleRecordUpdate(record);
            }
        }, { collection: "*" });

        // Handle records created or moved into the workspace.
        this.events.on("record.created", (event) => {
            const record = event.getRecord();
            if (record) {
                this.handleRecordUpdate(record);
            }
        }, { collection: "*" });

        this.events.on("record.moved", (event) => {
            const record = event.getRecord();
            if (record) {
                this.handleRecordUpdate(record);
            }
        });

        // Rebuild our status cache if Thymer reloads plugin data.
        this.events.on("reload", () => {
            this.initializeRecords();
        });

        // Safety net: check overdue tasks every minute.
        this.resetTimer = setInterval(() => {
            this.checkOverdueRecords();
        }, 60 * 1000);
    }

    onUnload() {
    if (this.resetTimer) {
        clearInterval(this.resetTimer);
        this.resetTimer = null;
    }

    this.statusCache?.clear();
}

    getStatus(record) {
        const property = record.prop("Status");
        return property ? property.choiceLabel() : null;
    }

    initializeRecords() {
        const records = this.data.getAllRecords();

        for (const record of records) {
            const status = this.getStatus(record);

            this.statusCache.set(record.guid, status);

            // Existing Done records without a reset date
            // start their countdown when the plugin initializes.
            if (status === "Done") {
                const lastReset = record.prop("Last Reset");

                if (lastReset && !lastReset.date()) {
                    lastReset.setFromDate(new Date());
                }
            }
        }

        this.checkOverdueRecords();
    }

    handleRecordUpdate(record) {
        const currentStatus = this.getStatus(record);
        const previousStatus = this.statusCache.get(record.guid);

        // Always update our cache before writing properties,
        // preventing our own updates from causing loops.
        this.statusCache.set(record.guid, currentStatus);

        // Only record a timestamp when entering Done.
        if (
            currentStatus === "Done" &&
            previousStatus !== "Done"
        ) {
            const lastReset = record.prop("Last Reset");

            if (lastReset) {
                lastReset.setFromDate(new Date());

                console.log(
                    `[Task Reset] Recorded completion: ${record.getName()}`
                );
            }
        }
    }

    checkOverdueRecords() {
        if (this.isChecking) return;

        this.isChecking = true;

        try {
            const records = this.data.getAllRecords();
            const now = Date.now();
            const DAY_MS = 24 * 60 * 60 * 1000;

            let resetCount = 0;

            for (const record of records) {
                try {
                    if (this.getStatus(record) !== "Done") {
                        continue;
                    }

                    const resetAfter = record.number("Reset After");

                    if (
                        resetAfter == null ||
                        !Number.isFinite(resetAfter) ||
                        resetAfter <= 0
                    ) {
                        continue;
                    }

                    const lastReset = record.date("Last Reset");

                    if (
                        !lastReset ||
                        !Number.isFinite(lastReset.getTime())
                    ) {
                        continue;
                    }

                    const elapsed = now - lastReset.getTime();

                    if (elapsed >= resetAfter * DAY_MS) {
                        const status = record.prop("Status");

                        if (status && status.setChoice("Not Done")) {
                            this.statusCache.set(
                                record.guid,
                                "Not Done"
                            );

                            resetCount++;

                            console.log(
                                `[Task Reset] ${record.getName()} -> Not Done`
                            );
                        }
                    }
                } catch (error) {
                    console.error(
                        `[Task Reset] Error processing ${record.getName()}:`,
                        error
                    );
                }
            }

            if (resetCount > 0) {
                console.log(
                    `[Task Reset] Reset ${resetCount} overdue records.`
                );
            }
        } catch (error) {
            console.error("[Task Reset] Scan error:", error);
        } finally {
            this.isChecking = false;
        }
    }
}
