'use client';

import React from 'react';

const Buttons = ({
  onRun,
  onWicket,
  onWide,
  onNoBall,
  onUndo,
  onSwap,
  onSecondInning,
  inningtf = true,
}) => {
  const runButtons = [0, 1, 2, 3, 4, 6];

  return (
    <div className="bg-white rounded-xl shadow-md p-3 sm:p-4 border border-gray-200 space-y-3">
      {/* Run Buttons */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {runButtons.map((run) => (
          <button
            key={run}
            onClick={() => onRun(run)}
            className="bg-green-500 hover:bg-green-600 active:scale-95 text-white font-bold py-3 rounded-lg shadow-sm transition text-base sm:text-lg"
          >
            {run}
          </button>
        ))}
      </div>

      {/* Extras & Wicket */}
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={onWide}
          className="bg-amber-400 hover:bg-amber-500 active:scale-95 text-gray-900 font-semibold py-2.5 rounded-lg shadow-sm transition text-sm"
        >
          Wide (+1)
        </button>
        <button
          onClick={onNoBall}
          className="bg-amber-400 hover:bg-amber-500 active:scale-95 text-gray-900 font-semibold py-2.5 rounded-lg shadow-sm transition text-sm"
        >
          No Ball (+1)
        </button>
        <button
          onClick={onWicket}
          className="bg-red-500 hover:bg-red-600 active:scale-95 text-white font-bold py-2.5 rounded-lg shadow-sm transition text-sm"
        >
          Wicket
        </button>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
        <button
          onClick={onSwap}
          className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2 rounded-lg transition text-xs sm:text-sm"
        >
          Swap Strike
        </button>
        <button
          onClick={onUndo}
          className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2 rounded-lg transition text-xs sm:text-sm"
        >
          Undo
        </button>
        {inningtf && (
          <button
            onClick={onSecondInning}
            className="col-span-2 sm:col-span-1 bg-green-700 hover:bg-green-800 text-white font-semibold py-2 rounded-lg transition text-xs sm:text-sm"
          >
            2nd Inning
          </button>
        )}
      </div>
    </div>
  );
};

export default Buttons;
