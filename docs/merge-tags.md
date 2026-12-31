<!-- Copyright (c) 2026, Avunu LLC and contributors
For license information, please see license.txt-->

# Merge tags

A merge tag stands for a value that is filled in when a template is sent, such as the recipient's first name.

## Insert a tag

Click **Insert merge tag** (the braces) in the toolbar, or type `{{` in the text. Type to search the list, move with the arrow keys and press Enter, or click a tag. Escape closes the list; braces you typed come back.

The editor shows a tag as a chip with the field's name. The saved value holds the Jinja, `{{ first_name }}`, as if you had typed it, so existing templates open with chips and a template still works without this app. Longer expressions, filters and statements, such as `{{ first_name | upper }}` or `{% if %}`, stay text that you can edit.

## Where tags are offered

| Document           | Field                            | Tags                                                                                                    |
| ------------------ | -------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Email Template** | Response                         | The fields of the **Reference DocType**                                                                 |
| **Notification**   | Message (a button above the box) | The fields of the **Document Type**, with dates and amounts formatted as the desk shows them, and today |

Other apps can add fields and tags. Only fields you have permission to read are listed.

## Add tags from your app

Name a source in your app's `hooks.py`, by DocType and field. The field has to be a **Text Editor** field.

```python
merge_tag_sources = {
	"Event Invitation": {
		"message": {
			"method": "my_app.invitations.merge_tags",
			"depends_on": ["event"],
		},
	},
}
```

`depends_on` lists the form fields your source reads, and can be left out. When the picker opens, it reads the list again if one of them has changed. Your method gets their current values, which may not be saved yet, and returns the tags:

```python
from frappe import _
from ui_text_editor.merge_tags import doctype_tags


def merge_tags(values: dict) -> list[dict]:
	return [
		{"value": "guest.first_name", "label": _("First Name"), "group": _("Guest")},
		*doctype_tags("Event", prefix="event."),
	]
```

- `value` is the Jinja expression without braces: a dotted name, or a call with at most one argument. It has to work in the context your app renders the template with.
- `label` is what the list and the chip show, and `group` is the heading it is listed under.
- `doctype_tags(doctype, prefix="", formatted=False)` returns a tag for each field of a DocType the user may read. With `formatted`, dates and numbers use the document's `get_formatted`, which needs the template's variable to be a Document rather than a dict.

When several apps name a source for one field, their tags are listed together. If two have the same `value`, the first is kept.

The hook alone does not make your app depend on this one: Frappe ignores it when this app is not installed. Importing `doctype_tags` does.
