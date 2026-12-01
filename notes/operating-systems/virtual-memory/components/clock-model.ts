export const REFERENCES = ['E', 'C', 'F', 'A', 'E', 'G'] as const;

export type ClockState = {
	frames: { page: string; accessed: boolean }[];
	hand: number;
	referenceIndex: number;
	scanning: boolean;
	hits: number;
	faults: number;
	message: string;
};

export function initialState(): ClockState {
	return {
		frames: ['A', 'B', 'C', 'D'].map((page, index) => ({
			page,
			accessed: index % 2 === 0,
		})),
		hand: 0,
		referenceIndex: 0,
		scanning: false,
		hits: 0,
		faults: 0,
		message:
			'Four frames are occupied. Reference E next; the hand starts at A.',
	};
}

export function step(state: ClockState): ClockState {
	if (state.referenceIndex >= REFERENCES.length) return state;

	const page = REFERENCES[state.referenceIndex];
	const frames = state.frames.map((frame) => ({ ...frame }));
	if (!state.scanning) {
		const resident = frames.find((frame) => frame.page === page);
		if (resident) {
			resident.accessed = true;
			return {
				...state,
				frames,
				referenceIndex: state.referenceIndex + 1,
				hits: state.hits + 1,
				message: `${page} is resident: set R = 1. The hand stays put.`,
			};
		}
	}

	const candidate = frames[state.hand];
	const hand = (state.hand + 1) % frames.length;
	const faults = state.faults + (state.scanning ? 0 : 1);
	if (candidate.accessed) {
		candidate.accessed = false;
		return {
			...state,
			frames,
			hand,
			faults,
			scanning: true,
			message: `${page} faults. ${candidate.page} has R = 1: clear it and advance the hand.`,
		};
	}

	const evicted = candidate.page;
	candidate.page = page;
	candidate.accessed = false;
	return {
		...state,
		frames,
		hand,
		faults,
		scanning: false,
		referenceIndex: state.referenceIndex + 1,
		message: `Replace ${evicted} with ${page} (R = 0), then advance the hand.`,
	};
}
