import React, { useState } from 'react';
import { AppMode } from '../types';

interface Props {
  onUnlock: () => void;
}

const DisguiseCalculator: React.FC<Props> = ({ onUnlock }) => {
  const [display, setDisplay] = useState('0');
  const secretCode = '1234';

  const handlePress = (val: string) => {
    if (val === 'C') {
      setDisplay('0');
      return;
    }
    if (val === '=') {
      if (display === secretCode) {
        onUnlock();
      } else {
        // Evaluate dummy math
        try {
          // eslint-disable-next-line no-eval
          setDisplay(eval(display).toString());
        } catch {
          setDisplay('Error');
        }
      }
      return;
    }
    setDisplay(prev => prev === '0' ? val : prev + val);
  };

  const buttons = [
    'C', '(', ')', '/',
    '7', '8', '9', '*',
    '4', '5', '6', '-',
    '1', '2', '3', '+',
    '0', '.', '=', ''
  ];

  return (
    <div className="h-screen w-full bg-gray-900 text-white flex flex-col p-4">
      <div className="flex-1 flex items-end justify-end p-6 text-6xl font-light font-mono truncate">
        {display}
      </div>
      <div className="grid grid-cols-4 gap-4 pb-8">
        {buttons.map((btn, i) => (
          <button
            key={i}
            onClick={() => handlePress(btn)}
            className={`
              h-20 rounded-full text-2xl font-medium transition-colors
              ${btn === '=' ? 'bg-orange-500 hover:bg-orange-400' : 
                ['C', '(', ')', '/', '*', '-', '+'].includes(btn) ? 'bg-gray-300 text-black hover:bg-gray-200' : 
                'bg-gray-700 hover:bg-gray-600'}
              ${btn === '' ? 'invisible' : ''}
            `}
          >
            {btn}
          </button>
        ))}
      </div>
      <div className="text-center text-gray-500 text-xs mt-2">
        Calculator v1.2
      </div>
    </div>
  );
};

export default DisguiseCalculator;
