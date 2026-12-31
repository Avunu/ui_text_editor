# Copyright (c) 2026, Avunu LLC and contributors
# For license information, please see license.txt

"""
Merge tags: the Jinja expressions a template field offers in the editor's tag picker.

An app says where a field's tags come from in its hooks, next to the code that renders the field:

	merge_tag_sources = {
		"Newsletter": {
			"message": {"method": "my_app.newsletter.merge_tags", "depends_on": ["audience"]},
		},
	}

The method gets a dict of the `depends_on` fields, as they are in the open form, and returns the tags:

	def merge_tags(values: dict) -> list[dict]:
		return [{"value": "first_name", "label": _("First Name"), "group": _("Recipient")}]

`value` is the expression, without its braces. Several apps may add tags to one field. The two sources
frappe's own templates need are here; `doctype_tags` helps an app write another.
"""

from collections.abc import Iterable
from typing import Any, NotRequired, TypedDict

import frappe
from frappe import _
from frappe.model import no_value_fields


class MergeTag(TypedDict):
	"""One tag of the picker."""

	value: str
	label: str
	group: NotRequired[str]


# Written the way the desk shows them: a raw value is an ISO date or a bare number.
FORMATTED_FIELDTYPES = {"Currency", "Date", "Datetime", "Duration", "Float", "Percent", "Time"}
# Fields with no text to merge.
SKIPPED_FIELDTYPES = {*no_value_fields, "Attach Image", "Geolocation", "JSON", "Password", "Signature"}


def extend_bootinfo(bootinfo: dict[str, Any]) -> None:
	"""Tell the desk which fields have merge tags, and the form fields each one's tags depend on."""
	bootinfo["merge_tag_fields"] = {
		doctype: {fieldname: source.get("depends_on", []) for fieldname, source in fields.items()}
		for doctype, fields in _sources().items()
	}


@frappe.whitelist(methods=["GET"])
def get_merge_tags(doctype: str, fieldname: str, values: str | None = None) -> list[MergeTag]:
	"""
	Return the merge tags of a template field.

	Args:
		doctype: The DocType with the template field
		fieldname: The template field
		values: JSON object of the form's `depends_on` fields
	"""
	if not (frappe.has_permission(doctype, "write") or frappe.has_permission(doctype, "create")):
		frappe.throw(_("Not permitted"), frappe.PermissionError)

	source = _sources().get(doctype, {}).get(fieldname, {})
	form = frappe.parse_json(values) if values else {}
	args = {field: form.get(field) for field in source.get("depends_on", [])}

	tags: dict[str, MergeTag] = {}
	for method in source.get("method", []):
		for tag in frappe.get_attr(method)(frappe._dict(args)):
			tags.setdefault(tag["value"], tag)
	return list(tags.values())


def doctype_tags(doctype: str | None, prefix: str = "", formatted: bool = False) -> list[MergeTag]:
	"""
	Return a tag for each field of a DocType the user may read.

	Args:
		doctype: The DocType whose documents the template is rendered with
		prefix: What the document is called in the template, as "doc." for `{{ doc.customer }}`
		formatted: Write dates and numbers as the desk shows them. The template's document has to be a
			Document, not a dict.
	"""
	if not (doctype and frappe.db.exists("DocType", doctype) and frappe.has_permission(doctype, "read")):
		return []

	meta = frappe.get_meta(doctype)
	group = _(doctype)
	permitted = set(meta.get_permitted_fieldnames())
	tags: list[MergeTag] = [{"value": f"{prefix}name", "label": _("ID"), "group": group}]
	for field in meta.fields:
		if field.fieldtype in SKIPPED_FIELDTYPES or field.fieldname not in permitted:
			continue
		value = f"{prefix}{field.fieldname}"
		if formatted and field.fieldtype in FORMATTED_FIELDTYPES:
			value = f'{prefix}get_formatted("{field.fieldname}")'
		tags.append({"value": value, "label": _(field.label or str(field.fieldname)), "group": group})
	return tags


def email_template_tags(values: dict[str, Any]) -> list[MergeTag]:
	"""Tags of an Email Template, which is rendered with a document's values as its variables."""
	return doctype_tags(values.get("reference_doctype"))


def notification_tags(values: dict[str, Any]) -> list[MergeTag]:
	"""Tags of a Notification, which is rendered with the document as `doc`."""
	return [
		*doctype_tags(values.get("document_type"), prefix="doc.", formatted=True),
		{"value": "frappe.utils.formatdate(nowdate())", "label": _("Today"), "group": _("General")},
	]


def _sources() -> dict[str, dict[str, dict[str, list[str]]]]:
	"""The `merge_tag_sources` hooks of all apps. Frappe merges them, with every value as a list."""
	hooks: Iterable[Any] | dict[str, Any] = frappe.get_hooks("merge_tag_sources")
	return hooks if isinstance(hooks, dict) else {}
