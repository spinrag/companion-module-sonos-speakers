import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ListWatcher } from '../list-watcher.js'

describe('ListWatcher', () => {
	beforeEach(() => {
		vi.useFakeTimers()
	})
	afterEach(() => {
		vi.useRealTimers()
	})

	it('only remembers the first version of each list, as the lists were loaded when connecting', () => {
		const reload = vi.fn()
		const watcher = new ListWatcher(reload, 100)
		watcher.note({ FavoritesUpdateID: 'X,1', RadioFavoritesUpdateID: 3, AlarmListVersion: 'X:9' })
		vi.advanceTimersByTime(1000)
		expect(reload).not.toHaveBeenCalled()
	})

	it.each([
		['favourites', { FavoritesUpdateID: 'X,2' }],
		['radio stations', { RadioFavoritesUpdateID: 4 }],
		['alarms', { AlarmListVersion: 'X:10' }],
	])('reloads when the %s change', (_name, change) => {
		const reload = vi.fn()
		const watcher = new ListWatcher(reload, 100)
		watcher.note({ FavoritesUpdateID: 'X,1', RadioFavoritesUpdateID: 3, AlarmListVersion: 'X:9' })

		watcher.note(change)
		vi.advanceTimersByTime(100)
		expect(reload).toHaveBeenCalledOnce()
	})

	it('ignores events without these versions, such as queue changes', () => {
		const reload = vi.fn()
		const watcher = new ListWatcher(reload, 100)
		watcher.note({ FavoritesUpdateID: 'X,1' })
		watcher.note({})
		watcher.note({ FavoritesUpdateID: '' })
		vi.advanceTimersByTime(1000)
		expect(reload).not.toHaveBeenCalled()
	})

	it('reloads once for a change reported by several speakers, or several changes close together', () => {
		const reload = vi.fn()
		const watcher = new ListWatcher(reload, 100)
		watcher.note({ FavoritesUpdateID: 'X,1' })

		watcher.note({ FavoritesUpdateID: 'X,2' })
		watcher.note({ FavoritesUpdateID: 'X,2' })
		vi.advanceTimersByTime(50)
		watcher.note({ FavoritesUpdateID: 'X,3' })
		vi.advanceTimersByTime(100)

		expect(reload).toHaveBeenCalledOnce()
	})

	it('does not reload after it is cancelled', () => {
		const reload = vi.fn()
		const watcher = new ListWatcher(reload, 100)
		watcher.note({ FavoritesUpdateID: 'X,1' })
		watcher.note({ FavoritesUpdateID: 'X,2' })

		watcher.cancel()
		vi.advanceTimersByTime(1000)
		expect(reload).not.toHaveBeenCalled()
	})
})
