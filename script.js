document.addEventListener('DOMContentLoaded', () => {

    // DOM Elements
    const cols = document.querySelectorAll('.col');
    const generateBtn = document.getElementById('generate-btn');
    const undoBtn = document.getElementById('undo-btn');
    const redoBtn = document.getElementById('redo-btn');
    const harmonySelect = document.getElementById('harmony-select');
    const formatSelect = document.getElementById('format-select');
    const toast = document.getElementById('toast');

    // History State
    let paletteHistory = [];
    let historyIndex = -1;

    // Harmony Rules
    const HARMONIES = [
        'monochromatic', 
        'analogous', 
        'complementary', 
        'triadic', 
        'split-complementary', 
        'square'
    ];

    // --- Color Logic ---

    // Generate a random hex color
    function generateRandomColor() {
        const hexCodes = '0123456789ABCDEF';
        let color = '#';
        for (let i = 0; i < 6; i++) {
            color += hexCodes[Math.floor(Math.random() * 16)];
        }
        return color;
    }

    // Convert Hex to HSL (so we can manipulate harmonies easier)
    function hexToHSL(H) {
        // Convert hex to RGB first
        let r = 0, g = 0, b = 0;
        if (H.length == 4) {
            r = "0x" + H[1] + H[1];
            g = "0x" + H[2] + H[2];
            b = "0x" + H[3] + H[3];
        } else if (H.length == 7) {
            r = "0x" + H[1] + H[2];
            g = "0x" + H[3] + H[4];
            b = "0x" + H[5] + H[6];
        }
        // Then to HSL
        r /= 255;
        g /= 255;
        b /= 255;
        let cmin = Math.min(r,g,b),
            cmax = Math.max(r,g,b),
            delta = cmax - cmin,
            h = 0,
            s = 0,
            l = 0;

        if (delta == 0)
            h = 0;
        else if (cmax == r)
            h = ((g - b) / delta) % 6;
        else if (cmax == g)
            h = (b - r) / delta + 2;
        else
            h = (r - g) / delta + 4;

        h = Math.round(h * 60);

        if (h < 0)
            h += 360;

        l = (cmax + cmin) / 2;
        s = delta == 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
        s = +(s * 100).toFixed(1);
        l = +(l * 100).toFixed(1);

        return {h, s, l};
    }

    // Convert HSL to Hex
    function hslToHex(h, s, l) {
      s /= 100;
      l /= 100;

      let c = (1 - Math.abs(2 * l - 1)) * s,
          x = c * (1 - Math.abs((h / 60) % 2 - 1)),
          m = l - c/2,
          r = 0,
          g = 0,
          b = 0;

      if (0 <= h && h < 60) {
        r = c; g = x; b = 0;
      } else if (60 <= h && h < 120) {
        r = x; g = c; b = 0;
      } else if (120 <= h && h < 180) {
        r = 0; g = c; b = x;
      } else if (180 <= h && h < 240) {
        r = 0; g = x; b = c;
      } else if (240 <= h && h < 300) {
        r = x; g = 0; b = c;
      } else if (300 <= h && h < 360) {
        r = c; g = 0; b = x;
      }
      
      // Having obtained RGB, convert channels to hex
      r = Math.round((r + m) * 255).toString(16);
      g = Math.round((g + m) * 255).toString(16);
      b = Math.round((b + m) * 255).toString(16);

      // Prepend 0s, if necessary
      if (r.length == 1) r = "0" + r;
      if (g.length == 1) g = "0" + g;
      if (b.length == 1) b = "0" + b;

      return "#" + r + g + b;
    }

    // Formatting Conversions
    function hexToRGBString(hex) {
        if (!hex) return 'rgb(0,0,0)'; // Error checking
        const r = parseInt(hex.substring(1, 3), 16);
        const g = parseInt(hex.substring(3, 5), 16);
        const b = parseInt(hex.substring(5, 7), 16);
        return `rgb(${r}, ${g}, ${b})`;
    }

    function hexToHSLString(hex) {
        if (!hex) return 'hsl(0,0%,0%)'; // Error checking
        const {h, s, l} = hexToHSL(hex);
        return `hsl(${h}, ${s}%, ${l}%)`;
    }


    function hexToHSBString(hex) {
        if (!hex) return 'hsb(0,0%,0%)';
        // Convert to RGB first
        let r = 0, g = 0, b = 0;
        // Simple hex parsing
        if (hex.length == 4) {
             r = "0x" + hex[1] + hex[1];
             g = "0x" + hex[2] + hex[2];
             b = "0x" + hex[3] + hex[3];
        } else if (hex.length == 7) {
             r = "0x" + hex[1] + hex[2];
             g = "0x" + hex[3] + hex[4];
             b = "0x" + hex[5] + hex[6];
        }
        r /= 255;
        g /= 255;
        b /= 255;

        let cmin = Math.min(r,g,b),
            cmax = Math.max(r,g,b),
            delta = cmax - cmin,
            h = 0,
            s = 0,
            v = cmax;

        if (delta == 0)
            h = 0;
        else if (cmax == r)
            h = ((g - b) / delta) % 6;
        else if (cmax == g)
            h = (b - r) / delta + 2;
        else
            h = (r - g) / delta + 4;

        h = Math.round(h * 60);
        if (h < 0) h += 360;

        s = cmax == 0 ? 0 : delta / cmax;
        
        s = Math.round(s * 100);
        v = Math.round(v * 100);

        return `hsb(${h}, ${s}%, ${v}%)`;
    }

    function hexToCMYKString(hex) {
        if (!hex) return 'cmyk(0%,0%,0%,0%)';
        // Convert to RGB
        let r = parseInt(hex.substring(1, 3), 16) / 255;
        let g = parseInt(hex.substring(3, 5), 16) / 255;
        let b = parseInt(hex.substring(5, 7), 16) / 255;

        let k = 1 - Math.max(r, g, b);
        let c = (1 - r - k) / (1 - k) || 0;
        let m = (1 - g - k) / (1 - k) || 0;
        let y = (1 - b - k) / (1 - k) || 0;

        // Round to whole numbers
        c = Math.round(c * 100);
        m = Math.round(m * 100);
        y = Math.round(y * 100);
        k = Math.round(k * 100);

        return `cmyk(${c}%, ${m}%, ${y}%, ${k}%)`;
    }

    // Check Luminance for text contrast (WCAG)
    function getLuminance(hex) {
        if (!hex) return 0; // Error checking
        const c = hex.substring(1);      // strip #
        const rgb = parseInt(c, 16);   // convert rrggbb to decimal
        const r = (rgb >> 16) & 0xff;  // extract red
        const g = (rgb >>  8) & 0xff;  // extract green
        const b = (rgb >>  0) & 0xff;  // extract blue

        return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    }

    function setTextColor(col, hex) {
        const luminance = getLuminance(hex);
        if(luminance > 0.5) {
            col.classList.remove('text-light');
            col.classList.add('text-dark');
        } else {
            col.classList.remove('text-dark');
            col.classList.add('text-light');
        }
    }


    // --- Palette Generation Logic ---

    function generatePalette() {
        // Actually, let's keep generatePalette as the ACTION of creating a NEW one.
        // And if we are here via Undo/Redo, we use a separate 'restoreState' function.
        
        performGeneration();
        
        // After generation, save state
        pushToHistory();
    }

    function performGeneration() {
        // Get selected harmony from dropdown
        let selectedHarmony = harmonySelect.value;
        
        // If 'random' is selected, pick one of the specific ones randomly
        if (selectedHarmony === 'random') {
            selectedHarmony = HARMONIES[Math.floor(Math.random() * HARMONIES.length)];
            // Optional: Update dropdown to show what was picked? 
            // No, usually "Random Rules" implies it keeps changing. 
            // We'll just use the logic but keep the dropdown on "Random Rules".
        }

        // We need a "base" color. 
        let baseColorHSL = hexToHSL(generateRandomColor()); 
        
        // Generate 5 HSL values based on harmony
        const colorsHSL = [];
        const baseH = baseColorHSL.h;
        const baseS = baseColorHSL.s;
        const baseL = baseColorHSL.l;
        
        // Helper to keep Hue in [0,360]
        const wrapHue = (h) => (h < 0 ? h + 360 : h > 360 ? h - 360 : h);

        switch(selectedHarmony) {
            case 'monochromatic':
                // Same hue, varying lightness/saturation
                for(let i=0; i<5; i++) {
                    colorsHSL.push({ h: baseH, s: baseS, l: Math.max(10, Math.min(90, baseL + (i*10 - 20))) });
                }
                break;
            case 'analogous':
                for(let i=0; i<5; i++) {
                    colorsHSL.push({ h: wrapHue(baseH + (i*30 - 60)), s: baseS, l: baseL });
                }
                break;
            case 'complementary':
                colorsHSL.push({h: baseH, s: baseS, l: baseL});
                colorsHSL.push({h: baseH, s: baseS, l: baseL - 20});
                colorsHSL.push({h: wrapHue(baseH + 180), s: baseS, l: baseL});
                colorsHSL.push({h: wrapHue(baseH + 180), s: baseS, l: baseL - 20});
                colorsHSL.push({h: baseH, s: Math.max(0, baseS - 30), l: 90});
                break;
            case 'split-complementary':
                colorsHSL.push({h: baseH, s: baseS, l: baseL});
                colorsHSL.push({h: wrapHue(baseH + 150), s: baseS, l: baseL});
                colorsHSL.push({h: wrapHue(baseH + 210), s: baseS, l: baseL});
                colorsHSL.push({h: baseH, s: baseS, l: baseL - 20}); 
                colorsHSL.push({h: wrapHue(baseH + 150), s: baseS, l: baseL - 20}); 
                break;
            case 'triadic':
                colorsHSL.push({h: baseH, s: baseS, l: baseL});
                colorsHSL.push({h: wrapHue(baseH + 120), s: baseS, l: baseL});
                colorsHSL.push({h: wrapHue(baseH + 240), s: baseS, l: baseL});
                colorsHSL.push({h: baseH, s: baseS, l: 90}); 
                colorsHSL.push({h: wrapHue(baseH + 120), s: baseS, l: 20}); 
                break;
            case 'square':
                colorsHSL.push({h: baseH, s: baseS, l: baseL});
                colorsHSL.push({h: wrapHue(baseH + 90), s: baseS, l: baseL});
                colorsHSL.push({h: wrapHue(baseH + 180), s: baseS, l: baseL});
                colorsHSL.push({h: wrapHue(baseH + 270), s: baseS, l: baseL});
                colorsHSL.push({h: baseH, s: 0, l: 50}); 
                break;
            default: 
                for(let i=0; i<5; i++) {
                    colorsHSL.push(hexToHSL(generateRandomColor()));
                }
                break;
        }

        // Apply to UI (respecting locks)
        cols.forEach((col, index) => {
            const isLocked = col.querySelector('.material-icons-outlined').innerText === 'lock';
            if (isLocked) {
                return;
            }

            const h = colorsHSL[index].h;
            const s = colorsHSL[index].s;
            const l = colorsHSL[index].l;
            const newColor = hslToHex(h, s, l);

            updateColumnColor(col, newColor);
        });
    }

    // --- History Management ---

    function pushToHistory() {
        // Current state is defined by the colors currently in the columns
        const state = [];
        cols.forEach(col => {
            state.push(col.dataset.hex);
        });
        
        // If we are in the middle of history and generate new, we chop off the future
        if (historyIndex < paletteHistory.length - 1) {
            paletteHistory = paletteHistory.slice(0, historyIndex + 1);
        }
        
        paletteHistory.push(state);
        historyIndex++;
        updateHistoryButtons();
    }

    function restoreState(index) {
        if (index < 0 || index >= paletteHistory.length) return; // Error checking
        
        const state = paletteHistory[index];
        cols.forEach((col, i) => {
            updateColumnColor(col, state[i]);
        });
        updateHistoryButtons();
    }

    function updateHistoryButtons() {
        undoBtn.disabled = historyIndex <= 0;
        redoBtn.disabled = historyIndex >= paletteHistory.length - 1;
    }

    function updateColumnColor(col, hex) {
        if (!hex) return; // Error checking
        const text = col.querySelector('.hex-code');
        const lockBtn = col.querySelector('.lock-btn');
        const copyBtn = col.querySelector('.copy-btn');
        
        // Always store the raw HEX in data-attribute for reference
        text.dataset.hex = hex;
        col.dataset.hex = hex; // Also store on the column itself for easier history access
        col.style.backgroundColor = hex;
        
        // 1. Determine which format to display text in
        const format = formatSelect.value;
        let displayText = hex; // default
        
        if (format === 'rgb') {
            displayText = hexToRGBString(hex);
        } else if (format === 'hsl') {
            displayText = hexToHSLString(hex);
        } else if (format === 'hsb') {
            displayText = hexToHSBString(hex);
        } else if (format === 'cmyk') {
            displayText = hexToCMYKString(hex);
        }
        
        text.innerText = displayText;
        text.dataset.copyValue = displayText; // store what to copy
        
        setTextColor(col, hex);
    }


    // --- Event Handlers ---

    // Initial Load
    generatePalette(); // This pushes first state 0 to history

    // Format Change Listener
    formatSelect.addEventListener('change', () => {
        // When format changes, we don't regenerate colors, we just re-render text
        cols.forEach(col => {
            const hex = col.dataset.hex;
            // Re-run update logic for text only (but updateColumnColor handles all, which is fine)
            if (hex) {
                updateColumnColor(col, hex);
            }
        });
    });

    // Spacebar Key press
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space') {
            e.preventDefault(); // stop scroll
            generatePalette();
        }
    });

    // Generate Button
    generateBtn.addEventListener('click', () => generatePalette());

    // Undo/Redo Click Handlers
    undoBtn.addEventListener('click', () => {
        if (historyIndex > 0) {
            historyIndex--;
            restoreState(historyIndex);
        }
    });

    redoBtn.addEventListener('click', () => {
        if (historyIndex < paletteHistory.length - 1) {
            historyIndex++;
            restoreState(historyIndex);
        }
    });

    // Column Interactions (Lock, Copy)
    cols.forEach(col => {
        const lockBtn = col.querySelector('.lock-btn');
        const copyBtn = col.querySelector('.copy-btn');
        const hexText = col.querySelector('.hex-code');
        const icon = lockBtn.querySelector('span');

        // Toggle Lock
        lockBtn.addEventListener('click', (e) => {
            e.stopPropagation(); // prevent triggering other things
            if (icon.innerText === 'lock_open') {
                icon.innerText = 'lock';
            } else {
                icon.innerText = 'lock_open';
            }
        });

        // Copy Color
        const copyToClipboard = (text) => {
            navigator.clipboard.writeText(text);
            showToast(`Copied ${text} to clipboard!`);
        };

        copyBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const val = hexText.dataset.copyValue || hexText.innerText;
            copyToClipboard(val);
        });

        // Also allow clicking the hex code itself to copy
        hexText.addEventListener('click', (e) => {
            e.stopPropagation();
            const val = hexText.dataset.copyValue || hexText.innerText;
            copyToClipboard(val);
        });
    });

    function showToast(msg) {
        toast.innerText = msg;
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
        }, 2000);
    }

});