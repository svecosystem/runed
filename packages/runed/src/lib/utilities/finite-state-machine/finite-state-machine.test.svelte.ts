import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Action, FiniteStateMachine } from "./finite-state-machine.svelte.js";

describe("FiniteStateMachine", () => {
	describe("simple toggle switch", () => {
		type myStates = "on" | "off";
		type myEvents = "toggle";

		let f: FiniteStateMachine<myStates, myEvents>;
		const offEnterHandler = vi.fn();
		const offExitHandler = vi.fn();
		const onEnterHandler = vi.fn();
		const onExitHandler = vi.fn();
		beforeEach(() => {
			offEnterHandler.mockClear();
			offExitHandler.mockClear();
			onEnterHandler.mockClear();
			onExitHandler.mockClear();
			f = new FiniteStateMachine<myStates, myEvents>("off", {
				off: {
					toggle: "on",
					_enter: offEnterHandler,
					_exit: offExitHandler,
				},
				on: {
					toggle: "off",
					_enter: onEnterHandler,
					_exit: onExitHandler,
				},
			});
		});

		it("starts in the off state", () => {
			expect(f.current).toBe("off");
		});

		it("toggles to on", () => {
			f.send("toggle");
			expect(f.current).toBe("on");
		});

		it("toggles to off", () => {
			f.send("toggle");
			f.send("toggle");
			expect(f.current).toBe("off");
		});

		it("does nothing for missing events", () => {
			const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
			// @ts-expect-error testing missing event
			f.send("NotAnEvent");
			expect(f.current).toBe("off");
			expect(warnSpy).toHaveBeenCalledOnce();
			expect(warnSpy).toHaveBeenCalledWith(
				"No action defined for event",
				"NotAnEvent",
				"in state",
				"off"
			);
			warnSpy.mockRestore();
		});

		it("synthetically calls _enter handler for initial state", () => {
			expect(f.current).toBe("off");
			expect(offEnterHandler).toHaveBeenCalledOnce();
			expect(offExitHandler).not.toHaveBeenCalled();
			expect(onEnterHandler).not.toHaveBeenCalled();
			expect(onExitHandler).not.toHaveBeenCalled();
		});

		it("calls _enter and _exit handlers", () => {
			f.send("toggle");
			expect(f.current).toBe("on");
			expect(offEnterHandler).toHaveBeenCalledOnce();
			expect(offExitHandler).toHaveBeenCalledOnce();
			expect(onEnterHandler).toHaveBeenCalledOnce();
			expect(onExitHandler).not.toHaveBeenCalled();
		});

		it("passes arguments array to _enter and _exit handlers", () => {
			const args = [1, 2, 3];
			f.send("toggle", ...args);
			expect(offEnterHandler).toHaveBeenCalledWith({
				from: null,
				to: "off",
				event: null,
				args: [],
			});
			expect(offExitHandler).toHaveBeenCalledWith({ from: "off", to: "on", event: "toggle", args });
			expect(onEnterHandler).toHaveBeenCalledWith({ from: "off", to: "on", event: "toggle", args });
			expect(onExitHandler).not.toHaveBeenCalled();
		});

		it("passes a single argument to _enter and _exit handlers", () => {
			const origin = { x: 0, y: 0 };
			f.send("toggle", origin);
			expect(offEnterHandler).toHaveBeenCalledWith({
				from: null,
				to: "off",
				event: null,
				args: [],
			});
			expect(offExitHandler).toHaveBeenCalledWith({
				from: "off",
				to: "on",
				event: "toggle",
				args: [origin],
			});
			expect(onEnterHandler).toHaveBeenCalledWith({
				from: "off",
				to: "on",
				event: "toggle",
				args: [origin],
			});
			expect(onExitHandler).not.toHaveBeenCalled();
		});
	});

	describe("action handlers instead of StateT strings", () => {
		type myStates = "on" | "off";
		type myEvents = "toggle";

		let f: FiniteStateMachine<myStates, myEvents>;
		const offEnterHandler = vi.fn();
		const offExitHandler = vi.fn();
		const onEnterHandler = vi.fn();
		const onExitHandler = vi.fn();
		const toggleOnAction = vi.fn(() => "on");
		const toggleOffAction = vi.fn(() => "off");
		beforeEach(() => {
			offEnterHandler.mockClear();
			offExitHandler.mockClear();
			onEnterHandler.mockClear();
			onExitHandler.mockClear();
			toggleOnAction.mockClear();
			toggleOffAction.mockClear();
			f = new FiniteStateMachine<myStates, myEvents>("off", {
				off: {
					toggle: toggleOnAction as Action<myStates>,
					_enter: offEnterHandler,
					_exit: offExitHandler,
				},
				on: {
					toggle: toggleOffAction as Action<myStates>,
					_enter: onEnterHandler,
					_exit: onExitHandler,
				},
			});
		});

		it("toggles to another state", () => {
			f.send("toggle");
			expect(toggleOnAction).toHaveBeenCalledOnce();
			expect(toggleOffAction).not.toHaveBeenCalled();
			expect(f.current).toBe("on");
		});

		it("does nothing for missing events", () => {
			const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
			// @ts-expect-error testing missing event
			f.send("notAnEvent");
			expect(toggleOnAction).not.toHaveBeenCalled();
			expect(toggleOffAction).not.toHaveBeenCalled();
			expect(f.current).toBe("off");
			warnSpy.mockRestore();
		});
	});

	describe("wildcard handlers", () => {
		type myStates = "on" | "off";
		type myEvents = "toggle" | "foo";

		let f: FiniteStateMachine<myStates, myEvents>;
		const offEnterHandler = vi.fn();
		const offExitHandler = vi.fn();
		const onEnterHandler = vi.fn();
		const onExitHandler = vi.fn();
		const wildcardHandler = vi.fn(() => "off");
		beforeEach(() => {
			offEnterHandler.mockClear();
			offExitHandler.mockClear();
			onEnterHandler.mockClear();
			onExitHandler.mockClear();
			wildcardHandler.mockClear();
			f = new FiniteStateMachine<myStates, myEvents>("off", {
				off: {
					toggle: "on",
					_enter: offEnterHandler,
					_exit: offExitHandler,
				},
				on: {
					toggle: "off",
					_enter: onEnterHandler,
					_exit: onExitHandler,
				},
				"*": {
					foo: wildcardHandler as Action<myStates>,
					toggle: wildcardHandler as Action<myStates>,
				},
			});
		});

		it("falls back to the wildcard state for missing events", () => {
			f.send("toggle");
			f.send("foo");
			expect(wildcardHandler).toHaveBeenCalledOnce();
			expect(f.current).toBe("off");
		});

		it("does not fall back to the wildcard state when it does not need to", () => {
			f.send("toggle");
			expect(wildcardHandler).not.toHaveBeenCalled();
			expect(f.current).toBe("on");
		});
	});

	describe("debounced sends outside the FSM", () => {
		type myStates = "on" | "off";
		type myEvents = "toggle";

		let f: FiniteStateMachine<myStates, myEvents>;
		const toggleOnAction = vi.fn(() => "on");
		const toggleOffAction = vi.fn(() => "off");
		const offEnterHandler = vi.fn();
		const offExitHandler = vi.fn();
		const onEnterHandler = vi.fn();
		const onExitHandler = vi.fn();
		beforeEach(() => {
			toggleOnAction.mockClear();
			toggleOffAction.mockClear();
			offEnterHandler.mockClear();
			offExitHandler.mockClear();
			onEnterHandler.mockClear();
			onExitHandler.mockClear();
			f = new FiniteStateMachine<myStates, myEvents>("off", {
				off: {
					toggle: toggleOnAction as Action<myStates>,
					_enter: offEnterHandler,
					_exit: offExitHandler,
				},
				on: {
					toggle: toggleOffAction as Action<myStates>,
					_enter: onEnterHandler,
					_exit: onExitHandler,
				},
			});
		});

		it("debounces the event", async () => {
			await Promise.any([f.debounce(50, "toggle"), f.debounce(50, "toggle")]);
			expect(toggleOnAction).toHaveBeenCalledOnce();
			expect(toggleOffAction).not.toHaveBeenCalled();
			expect(f.current).toBe("on");
		});

		it("debounces the event with different wait times", async () => {
			await Promise.any([f.debounce(100, "toggle"), f.debounce(50, "toggle")]);
			expect(toggleOnAction).toHaveBeenCalledOnce();
			expect(toggleOffAction).not.toHaveBeenCalled();
			expect(f.current).toBe("on");
		});

		it("invokes enter and exit handlers for debounced events", async () => {
			await f.debounce(100, "toggle");
			expect(offEnterHandler).toHaveBeenCalledOnce();
			expect(offExitHandler).toHaveBeenCalledOnce();
			expect(onEnterHandler).toHaveBeenCalledOnce();
			expect(onExitHandler).not.toHaveBeenCalled();
		});
	});

	describe("debounced sends in actions and lifecycle methods", () => {
		type myStates = "on" | "off";
		type myEvents = "toggle";

		let f: FiniteStateMachine<myStates, myEvents>;
		const toggleOnBounceback = vi.fn(() => {
			f.debounce(100, "toggle");
			return "on";
		});
		const onEnterBounceback = vi.fn(() => {
			f.debounce(50, "toggle");
		});
		const toggleOnAction = vi.fn(() => "on");
		const toggleOffAction = vi.fn(() => "off");
		const offEnterHandler = vi.fn();
		const offExitHandler = vi.fn();
		const onEnterHandler = vi.fn();
		const onExitHandler = vi.fn();
		beforeEach(() => {
			toggleOnAction.mockClear();
			toggleOffAction.mockClear();
			offEnterHandler.mockClear();
			offExitHandler.mockClear();
			onEnterHandler.mockClear();
			onExitHandler.mockClear();
			vi.useFakeTimers();
		});

		afterEach(() => {
			vi.restoreAllMocks();
		});

		it("handles debounce in an action", async () => {
			f = new FiniteStateMachine<myStates, myEvents>("off", {
				off: {
					toggle: toggleOnBounceback as Action<myStates>,
					_enter: offEnterHandler,
					_exit: offExitHandler,
				},
				on: {
					toggle: toggleOffAction as Action<myStates>,
					_enter: onEnterHandler,
					_exit: onExitHandler,
				},
			});
			const debounceSpy = vi.spyOn(f, "debounce");

			expect(offEnterHandler).toHaveBeenCalledOnce();
			f.send("toggle"); // send only one toggle, the debounce will send the other
			expect(toggleOnBounceback).toHaveBeenCalledOnce();
			expect(offExitHandler).toHaveBeenCalledOnce();
			expect(onEnterHandler).toHaveBeenCalledOnce();
			expect(debounceSpy).toHaveBeenCalledOnce();
			// now wait for the debounce to happen
			vi.runAllTimers();
			expect(toggleOffAction).toHaveBeenCalledOnce();
			expect(onExitHandler).toHaveBeenCalledOnce();
			expect(offEnterHandler).toHaveBeenCalledTimes(2);
			expect(f.current).toBe("off");
		});

		it("permits debounce in lifecycle methods", async () => {
			f = new FiniteStateMachine<myStates, myEvents>("off", {
				off: {
					toggle: toggleOnAction as Action<myStates>,
					_enter: offEnterHandler,
					_exit: offExitHandler,
				},
				on: {
					toggle: toggleOffAction as Action<myStates>,
					_enter: onEnterBounceback,
					_exit: onExitHandler,
				},
			});
			const debounceSpy = vi.spyOn(f, "debounce");

			expect(offEnterHandler).toHaveBeenCalledOnce();
			f.send("toggle"); // send only one toggle, the debounce will send the other

			expect(toggleOnAction).toHaveBeenCalledOnce();
			expect(offExitHandler).toHaveBeenCalledOnce();
			expect(onEnterBounceback).toHaveBeenCalledOnce();
			expect(debounceSpy).toHaveBeenCalledOnce();

			// now wait for the debounce to happen
			vi.runAllTimers();
			expect(toggleOffAction).toHaveBeenCalledOnce();
			expect(onExitHandler).toHaveBeenCalledOnce();
			expect(offEnterHandler).toHaveBeenCalledTimes(2);
			expect(f.current).toBe("off");
		});
	});
});

describe("typed event arguments", () => {
	type States = "on" | "off";
	type Events = "turnOn" | "turnOff";
	type EventMap = { turnOff: [message: string] };

	it("types send and debounce arguments and action parameters", async () => {
		vi.useRealTimers();
		const received: string[] = [];
		const f = new FiniteStateMachine<States, Events, EventMap>("off", {
			off: {
				turnOn: "on",
			},
			on: {
				turnOff(message) {
					received.push(message.toUpperCase());
					return "off";
				},
			},
		});

		f.send("turnOn");
		expect(f.current).toBe("on");

		f.send("turnOff", "Hello");
		expect(received).toEqual(["HELLO"]);
		expect(f.current).toBe("off");

		f.send("turnOn");
		await f.debounce(10, "turnOff", "World");
		expect(received).toEqual(["HELLO", "WORLD"]);
		expect(f.current).toBe("off");

		// @ts-expect-error turnOff requires a string argument
		void (() => f.send("turnOff", 1));
		// @ts-expect-error turnOn takes no arguments
		void (() => f.send("turnOn", "Hello"));
		// @ts-expect-error debounce uses the same typed event arguments
		void (() => f.debounce(10, "turnOff", 1));
	});

	it("narrows lifecycle metadata arguments by event", () => {
		const seen: string[] = [];
		const f = new FiniteStateMachine<States, Events, EventMap>("off", {
			off: { turnOn: "on" },
			on: { turnOff: "off" },
			"*": {
				_enter(meta) {
					if (meta.event === "turnOff") {
						const [message] = meta.args;
						seen.push(message);
					} else if (meta.event === "turnOn") {
						// @ts-expect-error turnOn has no event arguments
						void meta.args[0];
					} else {
						// @ts-expect-error initial metadata has no event arguments
						void meta.args[0];
					}
				},
			},
		});

		f.send("turnOn");
		f.send("turnOff", "done");
		expect(seen).toEqual(["done"]);
	});
});
