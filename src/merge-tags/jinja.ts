// Copyright (c) 2026, Avunu LLC and contributors
// For license information, please see license.txt

/**
 * Merge tags in the HTML of a field.
 *
 * A stored value holds a tag as the Jinja it is, `{{ first_name }}`, so the server renders it and any
 * other editor opens it. The editor holds it as an element, which it shows as one unit.
 */

export const TAG_ATTRIBUTE = "data-merge-tag";

/**
 * What the picker writes: a dotted name, or a call with one quoted or no argument, as
 * `doc.get_formatted("total")`. Longer expressions, filters and statements stay text, to be edited,
 * and so does `{{- first_name -}}`: writing it back as a tag would drop its whitespace control.
 */
const NAME = String.raw`[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*`;
const CALL = String.raw`\((?:"[\w ]*"|'[\w ]*'|${NAME}(?:\(\))?)?\)`;
const TAG = new RegExp(String.raw`\{\{\s*(${NAME}(?:${CALL})?)\s*\}\}`, "g");

export const toJinja = (value: string): string => `{{ ${value} }}`;

/** A text's parts: plain strings, and the expressions of its tags. */
export function splitTags(text: string): (string | { value: string })[] {
	const parts: (string | { value: string })[] = [];
	let end = 0;
	for (const match of text.matchAll(TAG)) {
		if (match.index > end) parts.push(text.slice(end, match.index));
		parts.push({ value: match[1] });
		end = match.index + match[0].length;
	}
	if (end < text.length) parts.push(text.slice(end));
	return parts;
}

/** Stored HTML -> editor HTML: each tag in running text becomes an element. */
export function tagsToElements(html: string): string {
	if (!html.includes("{{")) return html;
	const body = new DOMParser().parseFromString(html, "text/html").body;
	const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
	const texts: Text[] = [];
	while (walker.nextNode()) texts.push(walker.currentNode as Text);

	for (const text of texts) {
		// Code shows a tag; it does not use one.
		if (text.parentElement?.closest("pre, code")) continue;
		const parts = splitTags(text.data);
		if (!parts.some((part) => typeof part !== "string")) continue;
		text.replaceWith(
			...parts.map((part) => {
				if (typeof part === "string") return part;
				const element = document.createElement("span");
				element.setAttribute(TAG_ATTRIBUTE, part.value);
				return element;
			}),
		);
	}
	return body.innerHTML;
}

/** Editor HTML -> stored HTML: each element becomes its tag. */
export function elementsToTags(html: string): string {
	if (!html.includes(TAG_ATTRIBUTE)) return html;
	const body = new DOMParser().parseFromString(html, "text/html").body;
	for (const element of body.querySelectorAll(`span[${TAG_ATTRIBUTE}]`)) {
		element.replaceWith(toJinja(element.getAttribute(TAG_ATTRIBUTE) ?? ""));
	}
	return body.innerHTML;
}
