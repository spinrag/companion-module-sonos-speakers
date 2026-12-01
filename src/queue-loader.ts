/**
 * Runs favourite and radio station loads in the background, so the button press returns straight away.
 * Queueing a long playlist can take the speaker longer than Companion waits for an action.
 *
 * Loads for the same group run one at a time, so a second press cannot clear the queue while the first is still
 * adding tracks. When several presses arrive while a load is running, only the last of them is loaded.
 */
export class QueueLoader {
	readonly #running = new Map<string, Promise<void>>()
	readonly #latest = new Map<string, number>()
	#nextId = 0

	/** @param onError called with each load that fails, since there is no button press left to report it to */
	constructor(private readonly onError: (error: unknown) => void = () => {}) {}

	/**
	 * Start loading on the group with this coordinator, after any load already running there.
	 * The returned promise settles when the load has finished or was replaced; it never rejects.
	 */
	async run(coordinator: string, load: () => Promise<void>): Promise<void> {
		const id = ++this.#nextId
		this.#latest.set(coordinator, id)
		const previous = this.#running.get(coordinator) ?? Promise.resolve()
		const done = previous
			.then(async () => {
				if (this.#latest.get(coordinator) === id) await load()
			})
			.catch((e: unknown) => this.onError(e))
			.finally(() => {
				if (this.#running.get(coordinator) === done) this.#running.delete(coordinator)
			})
		this.#running.set(coordinator, done)
		return done
	}

	/** Wait until no loads are running */
	async idle(): Promise<void> {
		while (this.#running.size > 0) await Promise.all(this.#running.values())
	}
}
