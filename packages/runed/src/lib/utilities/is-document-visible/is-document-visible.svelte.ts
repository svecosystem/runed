import {
	defaultWindow,
	type ConfigurableDocument,
	type ConfigurableWindow,
} from "#lib/internal/configurable-globals.js";
import { BROWSER } from "esm-env";
import { on } from "svelte/events";
import { createSubscriber } from "svelte/reactivity";

export type IsDocumentVisibleOptions = ConfigurableWindow & ConfigurableDocument;

/**
 * Tracks whether the current document is visible (i.e., not hidden).
 * It listens to the "visibilitychange" event and updates reactively.
 *
 * @see {@link https://developer.mozilla.org/docs/Web/API/Document/visibilitychange_event}
 * @see {@link https://runed.dev/docs/utilities/is-document-visible}
 */
export class IsDocumentVisible {
	#fn: () => boolean;
	#subscribe: () => void;

	constructor(options: IsDocumentVisibleOptions = {}) {
		const window = options.window ?? defaultWindow;
		const document = options.document ?? window?.document;

		this.#fn = BROWSER ? () => (document ? !document.hidden : false) : () => false;
		this.#subscribe = document
			? createSubscriber((update) => on(document, "visibilitychange", update))
			: () => {};
	}

	get current() {
		this.#subscribe();
		return this.#fn();
	}
}
