import { describe, expect, it, vi, type Mock } from 'vitest'
import { QueueLoader } from '../queue-loader.js'

/** A load which finishes only when the test says so */
function slowLoad(): { load: Mock<() => Promise<void>>; finish: () => void } {
	let finish = (): void => {}
	const load = vi.fn<() => Promise<void>>(
		async () =>
			new Promise<void>((resolve) => {
				finish = resolve
			}),
	)
	return { load, finish: () => finish() }
}

describe('QueueLoader', () => {
	it('starts a load without waiting for it to finish', async () => {
		const loader = new QueueLoader()
		const first = slowLoad()
		void loader.run('A', first.load)
		await Promise.resolve()
		await Promise.resolve()

		expect(first.load).toHaveBeenCalledOnce()
		first.finish()
		await loader.idle()
	})

	it('waits for the running load on the same group, then runs only the latest press', async () => {
		const loader = new QueueLoader()
		const first = slowLoad()
		const second = vi.fn().mockResolvedValue(undefined)
		const third = vi.fn().mockResolvedValue(undefined)

		void loader.run('A', first.load)
		await vi.waitFor(() => expect(first.load).toHaveBeenCalled())
		void loader.run('A', second)
		void loader.run('A', third)
		await Promise.resolve()
		expect(third).not.toHaveBeenCalled()

		first.finish()
		await loader.idle()
		expect(second).not.toHaveBeenCalled()
		expect(third).toHaveBeenCalledOnce()
	})

	it('runs loads on different groups at the same time', async () => {
		const loader = new QueueLoader()
		const kitchen = slowLoad()
		const office = vi.fn().mockResolvedValue(undefined)

		void loader.run('A', kitchen.load)
		await loader.run('B', office)
		expect(office).toHaveBeenCalledOnce()

		kitchen.finish()
		await loader.idle()
	})

	it('reports a failed load and carries on with the next one', async () => {
		const onError = vi.fn()
		const loader = new QueueLoader(onError)
		const next = vi.fn().mockResolvedValue(undefined)

		await loader.run('A', async () => {
			throw new Error('speaker offline')
		})
		await loader.run('A', next)

		expect(onError).toHaveBeenCalledExactlyOnceWith(new Error('speaker offline'))
		expect(next).toHaveBeenCalledOnce()
	})
})
