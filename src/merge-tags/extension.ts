// Copyright (c) 2026, Avunu LLC and contributors
// For license information, please see license.txt

/** The editor's merge tag: an inline unit that shows the tag's name. */

import { InputRule, Node, mergeAttributes } from "@tiptap/core";
import { watch } from "vue";
import { TAG_ATTRIBUTE, toJinja } from "./jinja.ts";
import type { MergeTagStore } from "./store.ts";

declare module "@tiptap/core" {
	interface Commands<ReturnType> {
		mergeTag: {
			insertMergeTag: (value: string) => ReturnType;
			pickMergeTag: () => ReturnType;
		};
	}
}

export interface MergeTagOptions {
	store: MergeTagStore | undefined;
	/** Open the picker. `typed` is what the user typed to ask for it, now taken out. */
	pick: (typed: string) => void;
}

export const MergeTagNode = Node.create<MergeTagOptions>({
	name: "mergeTag",
	group: "inline",
	inline: true,
	atom: true,

	addOptions: () => ({ store: undefined, pick: () => {} }),

	addAttributes: () => ({
		value: {
			default: "",
			parseHTML: (element: HTMLElement) => element.getAttribute(TAG_ATTRIBUTE),
			renderHTML: ({ value }: { value: string }) => ({ [TAG_ATTRIBUTE]: value }),
		},
	}),

	parseHTML: () => [{ tag: `span[${TAG_ATTRIBUTE}]` }],

	// With the tag as its text, so a chip copied into another program is the tag there.
	renderHTML: ({ node, HTMLAttributes }) => [
		"span",
		mergeAttributes(HTMLAttributes),
		toJinja(node.attrs.value),
	],
	renderText: ({ node }) => toJinja(node.attrs.value),

	addNodeView() {
		const { store } = this.options;
		return ({ node }) => {
			const { value } = node.attrs;
			const dom = document.createElement("span");
			dom.className = "merge-tag";
			dom.title = toJinja(value);
			// The names arrive after the content.
			const stop = watch(
				() => store?.label(value) ?? value,
				(label) => (dom.textContent = label),
				{ immediate: true },
			);
			return { dom, destroy: stop };
		};
	},

	addCommands() {
		return {
			insertMergeTag:
				(value) =>
				({ commands }) =>
					commands.insertContent({ type: this.name, attrs: { value } }),
			pickMergeTag: () => () => {
				this.options.pick("");
				return true;
			},
		};
	},

	addInputRules() {
		return [
			new InputRule({
				find: /\{\{$/,
				handler: ({ range, state }) => {
					state.tr.delete(range.from, range.to);
					// The picker takes the focus, so not before the deletion is dispatched.
					setTimeout(() => this.options.pick("{{"));
				},
			}),
		];
	},
});
