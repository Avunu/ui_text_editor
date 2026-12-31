# Copyright (c) 2026, Avunu LLC and contributors
# For license information, please see license.txt

import json
from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase

from ui_text_editor.merge_tags import doctype_tags, extend_bootinfo, get_merge_tags

HERE = "ui_text_editor.tests.test_merge_tags"


def first_source(values: dict) -> list[dict]:
	return [{"value": "shared", "label": "First"}, {"value": "seen", "label": json.dumps(values)}]


def second_source(_values: dict) -> list[dict]:
	return [{"value": "shared", "label": "Second"}, {"value": "more", "label": "More"}]


def values(tags: list) -> list[str]:
	return [tag["value"] for tag in tags]


class TestMergeTags(IntegrationTestCase):
	def tearDown(self) -> None:
		frappe.set_user("Administrator")

	def test_an_email_template_offers_the_fields_of_its_doctype(self):
		tags = get_merge_tags("Email Template", "response", json.dumps({"reference_doctype": "ToDo"}))
		self.assertEqual(tags[0], {"value": "name", "label": "ID", "group": "ToDo"})
		self.assertIn("date", values(tags))
		self.assertNotIn("section_break_6", values(tags))
		self.assertEqual(get_merge_tags("Email Template", "response"), [])

	def test_a_notifications_tags_render_with_its_document(self):
		tags = get_merge_tags("Notification", "message", json.dumps({"document_type": "ToDo"}))
		self.assertIn("doc.status", values(tags))
		self.assertIn('doc.get_formatted("date")', values(tags))
		todo = frappe.get_doc({"doctype": "ToDo", "description": "Call", "date": "2026-01-31"})
		from frappe.email.doctype.notification.notification import get_context

		for value in values(tags):
			with self.subTest(value=value):
				frappe.render_template(f"{{{{ {value} }}}}", get_context(todo))
		html = frappe.render_template('{{ doc.get_formatted("date") }}', get_context(todo))
		self.assertEqual(html, todo.get_formatted("date"))

	def test_apps_add_to_one_fields_tags(self):
		sources = {
			"ToDo": {
				"description": {
					"method": [f"{HERE}.first_source", f"{HERE}.second_source"],
					"depends_on": ["status"],
				}
			}
		}
		with patch("ui_text_editor.merge_tags._sources", return_value=sources):
			form = json.dumps({"status": "Open", "owner": "not declared"})
			tags = get_merge_tags("ToDo", "description", form)
			boot: dict = {}
			extend_bootinfo(boot)
		self.assertEqual(values(tags), ["shared", "seen", "more"])
		self.assertEqual(tags[0]["label"], "First")
		self.assertEqual(json.loads(tags[1]["label"]), {"status": "Open"})
		self.assertEqual(boot["merge_tag_fields"], {"ToDo": {"description": ["status"]}})

	def test_a_field_with_no_source_has_no_tags(self):
		self.assertEqual(get_merge_tags("ToDo", "description"), [])
		self.assertEqual(doctype_tags("No Such DocType"), [])

	def test_only_who_may_write_the_template_reads_its_tags(self):
		frappe.set_user("Guest")
		with self.assertRaises(frappe.PermissionError):
			get_merge_tags("Notification", "message", json.dumps({"document_type": "User"}))
		self.assertEqual(doctype_tags("User"), [])
