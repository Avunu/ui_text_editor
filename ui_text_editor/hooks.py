# Copyright (c) 2026, Avunu LLC and contributors
# For license information, please see license.txt

app_name = "ui_text_editor"
app_title = "Rich Text Editor for Desk"
app_publisher = "Avunu LLC"
app_description = "Rich text editor from frappe-ui for every Text Editor field in the Frappe desk"
app_email = "mail@avunu.net"
app_license = "MIT"

# Frappe's About dialog takes the logo from here. not_listed keeps the app off the apps screen.
# app_logo_url would change the site's own logo.
add_to_apps_screen = [
	{
		"name": "ui_text_editor",
		"logo": "/assets/ui_text_editor/images/ui_text_editor-logo.svg",
		"title": "Rich Text Editor for Desk",
		"route": "/desk",
		"has_permission": "ui_text_editor.apps_screen.not_listed",
	}
]
app_include_js = "ui_text_editor.bundle.js"
app_include_css = "ui_text_editor.bundle.css"
extend_bootinfo = "ui_text_editor.merge_tags.extend_bootinfo"

# Where the merge tags of a template field come from (ui_text_editor/merge_tags.py). Any app may add
# its own: {doctype: {fieldname: {"method": source, "depends_on": [fieldnames the source reads]}}}
merge_tag_sources = {
	"Email Template": {
		"response": {
			"method": "ui_text_editor.merge_tags.email_template_tags",
			"depends_on": ["reference_doctype"],
		},
	},
	"Notification": {
		"message": {
			"method": "ui_text_editor.merge_tags.notification_tags",
			"depends_on": ["document_type"],
		},
	},
}
