#!/usr/bin/env node

import blessed from 'blessed';
import figlet from 'figlet';

const screen = blessed.screen({
  smartCSR: true,
  title: 'fffloyd',
  fullUnicode: true,
});

const colors = ['red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];

const fonts = [
  'Standard',
  'Big',
  'Ghost',
  'Block',
  'Lean',
  'Speed',
  '3D-ASCII',
  'Alphabet',
  'Banner',
  'Colossal',
];

let currentColorIndex = 0;
let currentFontIndex = 0;
let glitchMode = false;
let waveOffset = 0;
let pulseScale = 1.4;
let pulseDirection = 1;
let sizeScale = 1.4;
let sizeDirection = 1;
let positionX = 0;
let positionY = 0;
let positionTime = 0;

const box = blessed.box({
  parent: screen,
  top: 'center',
  left: 'center',
  width: '100%',
  height: '100%',
  content: '',
  tags: true,
  style: {
    fg: 'white',
    bg: 'black',
  },
});

const generateAsciiArt = (text, font, callback) => {
  figlet.text(
    text,
    {
      font: font,
      horizontalLayout: 'default',
      verticalLayout: 'default',
    },
    (err, data) => {
      if (err) {
        callback('fffloyd');
        return;
      }
      callback(data);
    }
  );
};

const applyWaveEffect = (text) => {
  const lines = text.split('\n');
  const waveLines = lines.map((line, index) => {
    const offset = Math.sin((index + waveOffset) * 0.3) * 3;
    const spaces = ' '.repeat(Math.max(0, Math.floor(offset + 10)));
    return spaces + line;
  });
  return waveLines.join('\n');
};

const applyGlitchEffect = (text) => {
  if (!glitchMode || Math.random() > 0.1) return text;

  const glitchChars = '!@#$%^&*()_+-=[]{}|;:,.<>?/~`';
  const lines = text.split('\n');
  const glitchedLines = lines.map((line) => {
    if (Math.random() > 0.3) return line;
    const chars = line.split('');
    const glitchedChars = chars.map((char) => {
      if (char !== ' ' && Math.random() > 0.7) {
        return glitchChars[Math.floor(Math.random() * glitchChars.length)];
      }
      return char;
    });
    return glitchedChars.join('');
  });
  return glitchedLines.join('\n');
};

const applyPulseEffect = (text) => {
  const lines = text.split('\n');
  const maxWidth = Math.max(...lines.map((l) => l.length));
  const scaledLines = lines.map((line) => {
    if (pulseScale === 1) return line;
    const padding = Math.floor(((maxWidth - line.length) * (1 - pulseScale)) / 2);
    const scaledLine = line
      .split('')
      .filter((_, i) => i % Math.ceil(1 / pulseScale) === 0)
      .join('');
    return ' '.repeat(Math.max(0, padding)) + scaledLine;
  });
  return scaledLines.join('\n');
};

const applySizeEffect = (text) => {
  const lines = text.split('\n');

  if (sizeScale > 1) {
    const expandedLines = [];
    lines.forEach((line) => {
      let expandedLine = '';
      for (const char of line) {
        expandedLine += char;
        if (char !== ' ' && sizeScale > 1.3) {
          expandedLine += char;
        }
      }
      expandedLines.push(expandedLine);
      if (sizeScale > 1.5 && line.trim()) {
        expandedLines.push(expandedLine);
      }
    });
    return expandedLines.join('\n');
  } else if (sizeScale < 1) {
    const shrinkFactor = Math.floor(1 / sizeScale);
    return lines
      .filter((_, i) => i % shrinkFactor === 0)
      .map((line) =>
        line
          .split('')
          .filter((_, i) => i % shrinkFactor === 0)
          .join('')
      )
      .join('\n');
  }

  return text;
};

const updateDisplay = () => {
  generateAsciiArt('fffloyd', fonts[currentFontIndex], (asciiArt) => {
    let processedText = asciiArt;
    processedText = applySizeEffect(processedText);
    processedText = applyWaveEffect(processedText);
    processedText = applyGlitchEffect(processedText);
    processedText = applyPulseEffect(processedText);

    const color = colors[currentColorIndex];
    const lines = processedText.split('\n');
    const height = lines.length;

    const baseVerticalPadding = Math.max(0, Math.floor((screen.height - height) / 2));

    const verticalPadding = baseVerticalPadding + Math.floor(positionY);

    const paddedLines = [
      ...Array(Math.max(0, verticalPadding)).fill(''),
      ...lines.map((line) => {
        const lineHorizontalPadding = Math.max(
          0,
          Math.floor((screen.width - line.length) / 2) + Math.floor(positionX)
        );
        return ' '.repeat(Math.max(0, lineHorizontalPadding)) + line;
      }),
    ];

    const coloredText = paddedLines.map((line) => `{${color}-fg}${line}{/${color}-fg}`).join('\n');

    box.setContent(coloredText);
    screen.render();
  });
};

const animationLoop = () => {
  currentColorIndex = (currentColorIndex + 1) % colors.length;
  waveOffset += 0.5;

  pulseScale += pulseDirection * 0.05;
  if (pulseScale >= 1.2 || pulseScale <= 0.8) {
    pulseDirection *= -1;
  }

  sizeScale += sizeDirection * 0.02;
  if (sizeScale >= 1.8 || sizeScale <= 0.6) {
    sizeDirection *= -1;
  }

  positionTime += 0.1;
  positionX = Math.sin(positionTime) * 15 + Math.cos(positionTime * 1.5) * 8;
  positionY = Math.cos(positionTime * 0.8) * 8 + Math.sin(positionTime * 1.2) * 5;

  if (Math.random() > 0.95) {
    glitchMode = !glitchMode;
    setTimeout(() => {
      glitchMode = false;
    }, 200);
  }

  if (Math.random() > 0.92) {
    currentFontIndex = (currentFontIndex + 1) % fonts.length;
  }

  updateDisplay();
};

screen.key(['q', 'escape', 'C-c'], () => {
  clearInterval(animationInterval);
  screen.destroy();
  process.exit(0);
});

screen.key(['space'], () => {
  currentFontIndex = (currentFontIndex + 1) % fonts.length;
});

screen.on('resize', () => {
  updateDisplay();
});

updateDisplay();
const animationInterval = setInterval(animationLoop, 100);

screen.render();
