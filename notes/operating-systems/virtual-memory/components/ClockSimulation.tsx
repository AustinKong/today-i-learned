import { useId, useState } from 'react';
import { initialState, REFERENCES, step } from './clock-model';
import styles from './ClockSimulation.module.css';

const positions = [
	{ left: '50%', top: '14%' },
	{ left: '82%', top: '50%' },
	{ left: '50%', top: '86%' },
	{ left: '18%', top: '50%' },
];
const pointers = [
	'M220 112V88',
	'M270 150H298',
	'M220 188V212',
	'M170 150H142',
];

export default function ClockSimulation() {
	const [state, setState] = useState(initialState);
	const id = useId().replaceAll(':', '');
	const complete = state.referenceIndex === REFERENCES.length;

	return (
		<div
			className={styles.simulation}
			role="group"
			aria-label="CLOCK page replacement simulation"
		>
			<div className={styles.references} aria-label="Page references">
				<span className={styles.label}>References</span>
				{REFERENCES.map((page, index) => (
					<span
						key={index}
						className={`${styles.reference} ${index === state.referenceIndex ? styles.current : ''} ${index < state.referenceIndex ? styles.done : ''}`}
						aria-current={index === state.referenceIndex ? 'step' : undefined}
					>
						{page}
					</span>
				))}
			</div>
			<div className={styles.ring}>
				<svg
					className={styles.arrows}
					viewBox="0 0 440 300"
					preserveAspectRatio="none"
					aria-hidden="true"
				>
					<defs>
						<marker
							id={`${id}-arrow`}
							markerWidth="7"
							markerHeight="7"
							refX="6"
							refY="3.5"
							orient="auto-start-reverse"
						>
							<path d="M0 0L7 3.5L0 7" fill="none" stroke="context-stroke" />
						</marker>
					</defs>
					<g
						fill="none"
						stroke="var(--subtle)"
						strokeWidth="1.5"
						markerEnd={`url(#${id}-arrow)`}
					>
						<path d="M280 42Q361 42 361 102" />
						<path d="M361 198Q361 258 280 258" />
						<path d="M160 258Q79 258 79 198" />
						<path d="M79 102Q79 42 160 42" />
					</g>
					<path
						d={pointers[state.hand]}
						fill="none"
						stroke="var(--foreground)"
						strokeWidth="2"
						markerEnd={`url(#${id}-arrow)`}
					/>
				</svg>
				<span className={styles.hand}>Hand</span>
				{state.frames.map((frame, index) => (
					<div
						key={index}
						className={`${styles.frame} ${index === state.hand ? styles.candidate : ''}`}
						style={positions[index]}
						aria-label={`Frame ${index}: page ${frame.page}, accessed bit ${Number(frame.accessed)}${index === state.hand ? ', next candidate' : ''}`}
					>
						<span className={styles.frameLabel}>Frame {index}</span>
						<span className={styles.page}>{frame.page}</span>
						<span className={styles.bit}>R = {Number(frame.accessed)}</span>
					</div>
				))}
			</div>
			<div className={styles.controls}>
				<button
					type="button"
					className={styles.step}
					onClick={() => setState(step)}
					disabled={complete}
				>
					Step
				</button>
				<button type="button" onClick={() => setState(initialState())}>
					Reset
				</button>
				<span className={styles.counts}>
					{state.hits} {state.hits === 1 ? 'hit' : 'hits'} · {state.faults}{' '}
					{state.faults === 1 ? 'fault' : 'faults'}
				</span>
			</div>
			<noscript>Enable JavaScript to step through the simulation.</noscript>
		</div>
	);
}
