# Thymer Task Board Reset plugin
Move tasks from Done to Not Done after a set amount of time automatically in a Board view.
![](https://i.imgur.com/GDYjBsT.png)

# Requirements
This only applies to pages with the Board view.  
It targets board categories with statuses named ``Done`` and ``Not Done``.  
If you want to use a different naming convention, replace those names in the ``plugin.json``.

# Usage
1. Create a Board with ``Done`` and ``Not Done`` statuses.
2. Add pages to the board.
3. For pages that you want to automatically revert from ``Done`` to ``Not Done`` after a set amount of days, add a ``Reset After`` property (type: ``Number``)
4. The plugin will automatically keep track of the last date and time where a page was moved from another status into ``Done``. Every minute, it will check if the number of days has passed for each page with the ``Reset After`` property, and move it back to ``Not Done.``

**Note**: For pages already in the Done category *before* the plugin was installed, the ``Last Reset`` date will be set to the time when the plugin was installed.  
You can view the ``Last Reset`` date if you give the board a property named ``Last Reset`` (type: Date/Time) and make it visible in your board's property settings.

# Install
1. Open Thymer and press Cmd+P/Ctrl+P to bring up the Command Palette, then select "Plugins".
2. Choose "Add Plugin" and "Install from URL," then put this URL: https://github.com/ShrineFox/thymer-task-board-reset

## Optional: Add Formatting
Suppose that you want a visual representation of how often a task resets.
The following ``Reset Frequency`` formula takes the ``Reset After`` numerical value and represents it with text.
So if you want the ``Reset Frequency`` property to be shown on your cards with a prefix and suffix like ``Every {x} days``, do the following.

1. Create a new property in your board. ``Board Settings > Properties > Add Property > Formula``
2. Name the new formula ``Reset Frequency`` and go to the formula's code editor. Paste the following code:

```js
class Plugin extends CollectionPlugin {
    onLoad() {
        this.properties.formula("Reset Frequency", ({ record }) => {
            const days = record.number("Reset After");

            if (days == null) return null;

            return `Every ${days} days`;
        });
    }
}

```
