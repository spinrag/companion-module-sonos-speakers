/** The version numbers the speakers report for the lists the module loads */
export interface ListVersions {
	FavoritesUpdateID?: string | number
	RadioFavoritesUpdateID?: string | number
	AlarmListVersion?: string | number
}

const FIELDS: (keyof ListVersions)[] = ['FavoritesUpdateID', 'RadioFavoritesUpdateID', 'AlarmListVersion']

/**
 * Reloads the favourites, radio stations and alarms when the speakers report that one of them changed,
 * for example after a favourite is saved in the Sonos app.
 *
 * Every speaker reports the same household-wide version numbers, so a change is reloaded once,
 * however many speakers report it. The first version seen of each list is only remembered, as the lists
 * were loaded when connecting.
 */
export class ListWatcher {
	readonly #seen = new Map<keyof ListVersions, string>()
	#timer: NodeJS.Timeout | undefined

	/**
	 * @param reload loads the lists again
	 * @param delayMs how long to wait for more changes before reloading, as saving in the app can send several
	 */
	constructor(
		private readonly reload: () => void,
		private readonly delayMs = 2000,
	) {}

	/** Note the versions from a speaker event */
	note(event: ListVersions): void {
		let changed = false
		for (const field of FIELDS) {
			const value = event[field]
			if (value === undefined || value === '') continue
			const version = String(value)
			const previous = this.#seen.get(field)
			this.#seen.set(field, version)
			if (previous !== undefined && previous !== version) changed = true
		}
		if (changed) this.#schedule()
	}

	/** Stop a reload which is waiting, when the connection closes */
	cancel(): void {
		if (this.#timer) clearTimeout(this.#timer)
		this.#timer = undefined
	}

	#schedule(): void {
		this.cancel()
		this.#timer = setTimeout(() => {
			this.#timer = undefined
			this.reload()
		}, this.delayMs)
	}
}
