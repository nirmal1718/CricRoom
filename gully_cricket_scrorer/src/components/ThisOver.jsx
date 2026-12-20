'use client';

import React from 'react';

const ThisOver = ({ divs = [], over = 0 }) => {
  return (
    <div className="bg-white rounded-xl shadow-md p-3 sm:p-4 border border-gray-200">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs sm:text-sm font-semibold text-gray-600 mr-1">
          This Over ({over}):
        </span>
        {divs.length === 0 ? (
          <span className="text-xs text-gray-400 italic">No balls bowled yet</span>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            {divs.map((ball, idx) => {
              let badgeClass = 'bg-gray-200 text-gray-800';
              if (ball === '4') badgeClass = 'bg-blue-500 text-white';
              else if (ball === '6') badgeClass = 'bg-green-500 text-white';
              else if (ball === 'W') badgeClass = 'bg-red-500 text-white';
              else if (ball === 'WD' || ball === 'NB') badgeClass = 'bg-amber-400 text-gray-900';

              return (
                <span
                  key={idx}
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-bold shadow-sm ${badgeClass}`}
                >
                  {ball}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default ThisOver;
