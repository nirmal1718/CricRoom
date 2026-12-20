'use client';

import React from 'react';
import Link from 'next/link';

const Score = ({
  bat1 = 'Batsman 1',
  bat2 = 'Batsman 2',
  bowl = 'Bowler 1',
  player1runs = 0,
  player1balls = 0,
  player1fours = 0,
  player1sixs = 0,
  player1sr = 0,
  player2runs = 0,
  player2balls = 0,
  player2fours = 0,
  player2sixs = 0,
  player2sr = 0,
  playertf = true,
  bowlerruns = 0,
  bowlerwickets = 0,
  bowlerballs = 0,
}) => {
  const bowlerOvers = `${Math.floor(bowlerballs / 6)}.${bowlerballs % 6}`;
  const bowlerEcon = bowlerballs > 0 ? ((bowlerruns / bowlerballs) * 6).toFixed(2) : '0.00';

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-200">
      {/* Batting Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-gray-100 text-gray-600 uppercase text-[11px] sm:text-xs">
            <tr>
              <th className="py-2.5 px-3 sm:px-4">Batsman</th>
              <th className="py-2.5 px-2 text-right">R</th>
              <th className="py-2.5 px-2 text-right">B</th>
              <th className="py-2.5 px-2 text-right">4s</th>
              <th className="py-2.5 px-2 text-right">6s</th>
              <th className="py-2.5 px-3 sm:px-4 text-right">SR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-gray-800">
            <tr className={playertf ? 'bg-green-50 font-semibold' : ''}>
              <td className="py-2.5 px-3 sm:px-4 flex items-center gap-1.5">
                <Link href={`/player/${encodeURIComponent(bat1)}`} className="truncate max-w-[120px] sm:max-w-none hover:underline">
                  {bat1}
                </Link>
                {playertf && <span className="text-green-600 font-bold">*</span>}
              </td>
              <td className="py-2.5 px-2 text-right">{player1runs}</td>
              <td className="py-2.5 px-2 text-right">{player1balls}</td>
              <td className="py-2.5 px-2 text-right">{player1fours}</td>
              <td className="py-2.5 px-2 text-right">{player1sixs}</td>
              <td className="py-2.5 px-3 sm:px-4 text-right">{player1sr}</td>
            </tr>
            <tr className={!playertf ? 'bg-green-50 font-semibold' : ''}>
              <td className="py-2.5 px-3 sm:px-4 flex items-center gap-1.5">
                <Link href={`/player/${encodeURIComponent(bat2)}`} className="truncate max-w-[120px] sm:max-w-none hover:underline">
                  {bat2}
                </Link>
                {!playertf && <span className="text-green-600 font-bold">*</span>}
              </td>
              <td className="py-2.5 px-2 text-right">{player2runs}</td>
              <td className="py-2.5 px-2 text-right">{player2balls}</td>
              <td className="py-2.5 px-2 text-right">{player2fours}</td>
              <td className="py-2.5 px-2 text-right">{player2sixs}</td>
              <td className="py-2.5 px-3 sm:px-4 text-right">{player2sr}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Bowler Row */}
      <div className="bg-gray-50 border-t border-gray-200 px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-gray-700">
        <div>
          <span className="text-gray-500 mr-1.5">Bowler:</span>
          <Link href={`/player/${encodeURIComponent(bowl)}`} className="font-semibold text-gray-900 hover:underline">
            {bowl}
          </Link>
        </div>
        <div className="flex items-center gap-3 sm:gap-4 font-medium">
          <span>O: {bowlerOvers}</span>
          <span>R: {bowlerruns}</span>
          <span>W: {bowlerwickets}</span>
          <span className="text-green-700 font-semibold">Econ: {bowlerEcon}</span>
        </div>
      </div>
    </div>
  );
};

export default Score;
