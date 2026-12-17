import React from 'react';

const RANGES = [['10', 'Last 10'], ['20', 'Last 20'], ['all', 'All time']];

/** Last 10 / Last 20 / All time, as on the former trend charts. */
const RangeToggle = ({ value, onChange }) => (
    <div className="seg seg--tight" role="group" aria-label="Time range">
        {RANGES.map(([k, l]) => (
            <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)}>{l}</button>
        ))}
    </div>
);

export default RangeToggle;
