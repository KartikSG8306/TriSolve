/**
 * TriSolve — App Controller
 * Handles UI interactions, canvas drawing, and result display.
 */

(function () {
    'use strict';

    // ============================================
    // DOM References
    // ============================================
    const sideInputs = {
        a: document.getElementById('side-a'),
        b: document.getElementById('side-b'),
        c: document.getElementById('side-c')
    };

    const angleInputs = {
        A: document.getElementById('angle-A'),
        B: document.getElementById('angle-B'),
        C: document.getElementById('angle-C')
    };

    const solveBtn = document.getElementById('solve-btn');
    const resetBtn = document.getElementById('reset-btn');
    const canvas = document.getElementById('triangle-canvas');
    const ctx = canvas.getContext('2d');
    const placeholder = document.getElementById('canvas-placeholder');
    const resultsSection = document.getElementById('results-section');
    const errorToast = document.getElementById('error-toast');
    const errorText = document.getElementById('error-text');
    const header = document.getElementById('app-header');

    // Result value elements
    const resultVals = {
        a: document.getElementById('result-val-a'),
        b: document.getElementById('result-val-b'),
        c: document.getElementById('result-val-c'),
        A: document.getElementById('result-val-A'),
        B: document.getElementById('result-val-B'),
        C: document.getElementById('result-val-C')
    };

    const resultItems = {
        a: document.getElementById('result-a'),
        b: document.getElementById('result-b'),
        c: document.getElementById('result-c'),
        A: document.getElementById('result-A'),
        B: document.getElementById('result-B'),
        C: document.getElementById('result-C')
    };

    // Property elements
    const propEls = {
        perimeter: document.getElementById('prop-perimeter'),
        area: document.getElementById('prop-area'),
        height: document.getElementById('prop-height'),
        inradius: document.getElementById('prop-inradius'),
        circumradius: document.getElementById('prop-circumradius'),
        type: document.getElementById('prop-type')
    };

    const typeBadge = document.getElementById('triangle-type-badge');
    const methodText = document.getElementById('method-text');

    // ============================================
    // Canvas Setup
    // ============================================
    let dpr = window.devicePixelRatio || 1;
    let canvasWidth, canvasHeight;

    function resizeCanvas() {
        const wrapper = canvas.parentElement;
        const rect = wrapper.getBoundingClientRect();
        canvasWidth = rect.width;
        canvasHeight = rect.height;
        canvas.width = canvasWidth * dpr;
        canvas.height = canvasHeight * dpr;
        canvas.style.width = canvasWidth + 'px';
        canvas.style.height = canvasHeight + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // ============================================
    // Get Input Values
    // ============================================
    function getInputValues() {
        const val = (input) => {
            return input.value === '' ? null : Number(input.value);
        };
        return {
            a: val(sideInputs.a),
            b: val(sideInputs.b),
            c: val(sideInputs.c),
            A: val(angleInputs.A),
            B: val(angleInputs.B),
            C: val(angleInputs.C)
        };
    }

    // ============================================
    // Show/Hide Error
    // ============================================
    let errorTimeout;
    function showError(msg) {
        errorText.textContent = msg;
        errorToast.classList.add('visible');
        clearTimeout(errorTimeout);
        errorTimeout = setTimeout(() => {
            errorToast.classList.remove('visible');
        }, 5000);
    }

    function hideError() {
        errorToast.classList.remove('visible');
    }

    // ============================================
    // Draw Triangle on Canvas
    // ============================================
    function drawTriangle(solution) {
        const { a, b, c, A, B, C } = solution;

        resizeCanvas();
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);

        const padding = 50;
        const availW = canvasWidth - 2 * padding;
        const availH = canvasHeight - 2 * padding;

        // Calculate triangle vertices
        // Place side c along the bottom (from vertex C at left to vertex B at right)
        // Vertex A is at bottom-left, B at bottom-right, C at top
        // Actually let's use standard: vertex A opposite side a, etc.
        // Place side a (BC) at bottom
        // B at left, C at right, A at top

        const C_rad = C * Math.PI / 180;
        const B_rad = B * Math.PI / 180;

        // Place B at origin, C along x-axis at distance a
        let Bx = 0, By = 0;
        let Cx = a, Cy = 0;
        // A is at angle B from B
        let Ax = c * Math.cos(B_rad);
        let Ay = -c * Math.sin(B_rad); // negative y because canvas y is inverted

        // Find bounding box
        const minX = Math.min(Ax, Bx, Cx);
        const maxX = Math.max(Ax, Bx, Cx);
        const minY = Math.min(Ay, By, Cy);
        const maxY = Math.max(Ay, By, Cy);

        const triW = maxX - minX;
        const triH = maxY - minY;

        // Scale to fit
        const scale = Math.min(availW / triW, availH / triH) * 0.85;

        // Center
        const offsetX = (canvasWidth - triW * scale) / 2 - minX * scale;
        const offsetY = (canvasHeight - triH * scale) / 2 - minY * scale;

        const transform = (x, y) => [x * scale + offsetX, y * scale + offsetY];

        const [pAx, pAy] = transform(Ax, Ay);
        const [pBx, pBy] = transform(Bx, By);
        const [pCx, pCy] = transform(Cx, Cy);

        // Draw angle arcs
        drawAngleArc(pAx, pAy, pBx, pBy, pCx, pCy, A, 'A');
        drawAngleArc(pBx, pBy, pAx, pAy, pCx, pCy, B, 'B');
        drawAngleArc(pCx, pCy, pAx, pAy, pBx, pBy, C, 'C');

        // Draw triangle fill
        ctx.beginPath();
        ctx.moveTo(pAx, pAy);
        ctx.lineTo(pBx, pBy);
        ctx.lineTo(pCx, pCy);
        ctx.closePath();

        const gradient = ctx.createLinearGradient(pAx, pAy, pCx, pCy);
        gradient.addColorStop(0, 'rgba(108, 99, 255, 0.08)');
        gradient.addColorStop(1, 'rgba(255, 101, 132, 0.08)');
        ctx.fillStyle = gradient;
        ctx.fill();

        // Draw triangle edges
        ctx.beginPath();
        ctx.moveTo(pAx, pAy);
        ctx.lineTo(pBx, pBy);
        ctx.lineTo(pCx, pCy);
        ctx.closePath();

        const edgeGrad = ctx.createLinearGradient(pAx, pAy, pCx, pCy);
        edgeGrad.addColorStop(0, '#6C63FF');
        edgeGrad.addColorStop(1, '#FF6584');
        ctx.strokeStyle = edgeGrad;
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Draw vertices
        const vertices = [
            { x: pAx, y: pAy, color: '#6C63FF', label: 'A' },
            { x: pBx, y: pBy, color: '#B06CFF', label: 'B' },
            { x: pCx, y: pCy, color: '#FF6584', label: 'C' }
        ];

        vertices.forEach(v => {
            // Glow
            ctx.beginPath();
            ctx.arc(v.x, v.y, 8, 0, Math.PI * 2);
            ctx.fillStyle = v.color + '30';
            ctx.fill();

            // Point
            ctx.beginPath();
            ctx.arc(v.x, v.y, 4, 0, Math.PI * 2);
            ctx.fillStyle = v.color;
            ctx.fill();
        });

        // Draw vertex labels
        ctx.font = '600 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const centroidX = (pAx + pBx + pCx) / 3;
        const centroidY = (pAy + pBy + pCy) / 3;

        vertices.forEach(v => {
            const dx = v.x - centroidX;
            const dy = v.y - centroidY;
            const len = Math.sqrt(dx * dx + dy * dy);
            const labelDist = 22;
            const lx = v.x + (dx / len) * labelDist;
            const ly = v.y + (dy / len) * labelDist;

            ctx.fillStyle = v.color;
            ctx.fillText(v.label, lx, ly);
        });

        // Draw side labels
        ctx.font = '500 11px "JetBrains Mono", monospace';
        ctx.fillStyle = '#8888aa';

        // Side a (BC) — between B and C
        drawSideLabel(pBx, pBy, pCx, pCy, `a = ${formatNum(a)}`, centroidX, centroidY);
        // Side b (AC) — between A and C
        drawSideLabel(pAx, pAy, pCx, pCy, `b = ${formatNum(b)}`, centroidX, centroidY);
        // Side c (AB) — between A and B
        drawSideLabel(pAx, pAy, pBx, pBy, `c = ${formatNum(c)}`, centroidX, centroidY);

        placeholder.classList.add('hidden');
    }

    function drawSideLabel(x1, y1, x2, y2, text, cx, cy) {
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;

        // Push label away from centroid
        const dx = mx - cx;
        const dy = my - cy;
        const len = Math.sqrt(dx * dx + dy * dy);
        const pushDist = 18;
        const lx = mx + (dx / len) * pushDist;
        const ly = my + (dy / len) * pushDist;

        ctx.fillText(text, lx, ly);
    }

    function drawAngleArc(vx, vy, p1x, p1y, p2x, p2y, angleDeg, label) {
        const radius = 20;

        let angle1 = Math.atan2(p1y - vy, p1x - vx);
        let angle2 = Math.atan2(p2y - vy, p2x - vx);

        // Ensure we draw the smaller arc
        let diff = angle2 - angle1;
        while (diff > Math.PI) diff -= 2 * Math.PI;
        while (diff < -Math.PI) diff += 2 * Math.PI;

        const startAngle = diff > 0 ? angle1 : angle2;
        const endAngle = diff > 0 ? angle2 : angle1;

        ctx.beginPath();
        ctx.arc(vx, vy, radius, startAngle, endAngle);
        ctx.strokeStyle = 'rgba(108, 99, 255, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Label
        const midAngle = (startAngle + endAngle) / 2;
        // Handle wrapping
        let ma = midAngle;
        if (Math.abs(endAngle - startAngle) > Math.PI) {
            ma = midAngle + Math.PI;
        }
        const labelR = radius + 14;
        const lx = vx + labelR * Math.cos(ma);
        const ly = vy + labelR * Math.sin(ma);

        ctx.font = '500 10px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(108, 99, 255, 0.7)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${formatNum(angleDeg)}°`, lx, ly);
    }

    function formatNum(n) {
        if (Number.isInteger(n)) return n.toString();
        return n.toFixed(2).replace(/\.?0+$/, '');
    }

    function clearCanvas() {
        resizeCanvas();
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);
        placeholder.classList.remove('hidden');
    }

    // ============================================
    // Display Results
    // ============================================
    function displayResults(result) {
        const { solution, computed, method, properties } = result;

        // Update result values
        ['a', 'b', 'c'].forEach(key => {
            resultVals[key].textContent = formatNum(solution[key]);
            if (computed.has(key)) {
                resultItems[key].classList.add('was-computed');
            } else {
                resultItems[key].classList.remove('was-computed');
            }
        });

        ['A', 'B', 'C'].forEach(key => {
            resultVals[key].textContent = formatNum(solution[key]) + '°';
            if (computed.has(key)) {
                resultItems[key].classList.add('was-computed');
            } else {
                resultItems[key].classList.remove('was-computed');
            }
        });

        // Update properties
        propEls.perimeter.textContent = formatNum(properties.perimeter);
        propEls.area.textContent = formatNum(properties.area);
        propEls.height.textContent = formatNum(properties.height);
        propEls.inradius.textContent = formatNum(properties.inradius);
        propEls.circumradius.textContent = formatNum(properties.circumradius);
        propEls.type.textContent = properties.type;

        // Update badge and method
        typeBadge.textContent = properties.type;
        methodText.textContent = 'Solved using ' + method;

        // Show results section with animation
        resultsSection.classList.remove('hidden');
        resultsSection.style.animation = 'none';
        // Trigger reflow
        resultsSection.offsetHeight;
        resultsSection.style.animation = 'resultsSlideIn 0.6s var(--ease-out)';

        // Draw triangle
        drawTriangle(solution);

        // Scroll to results
        setTimeout(() => {
            resultsSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 100);
    }

    // ============================================
    // Solve Handler
    // ============================================
    const solutionPicker = document.getElementById('solution-picker');
    const solutionSelect = document.getElementById('solution-select');
    let currentSolutions = [];

    solutionSelect.addEventListener('change', () => {
        const selected = currentSolutions[Number(solutionSelect.value)];
        if (selected) displayResults(selected);
    });

    function handleSolve() {
        hideError();
        const input = getInputValues();

        try {
            const result = TriangleSolver.solve(input);
            currentSolutions = [result, ...result.alternatives];
            solutionPicker.classList.toggle('hidden', currentSolutions.length < 2);
            solutionSelect.replaceChildren(...currentSolutions.map((_, index) => {
                const option = document.createElement('option');
                option.value = String(index);
                option.textContent = 'Triangle ' + (index + 1);
                return option;
            }));
            displayResults(result);
        } catch (err) {
            solutionPicker.classList.add('hidden');
            currentSolutions = [];
            showError(err.message);
            resultsSection.classList.add('hidden');
            clearCanvas();
        }
    }

    // ============================================
    // Reset Handler
    // ============================================
    function handleReset() {
        // Clear all inputs
        Object.values(sideInputs).forEach(input => {
            input.value = '';
            input.classList.remove('computed');
        });
        Object.values(angleInputs).forEach(input => {
            input.value = '';
            input.classList.remove('computed');
        });

        solutionPicker.classList.add('hidden');
        currentSolutions = [];

        // Hide results
        resultsSection.classList.add('hidden');
        hideError();
        clearCanvas();

        // Focus first input
        sideInputs.a.focus();
    }

    // ============================================
    // Event Listeners
    // ============================================
    solveBtn.addEventListener('click', handleSolve);
    resetBtn.addEventListener('click', handleReset);

    // Solve on Enter key
    [...Object.values(sideInputs), ...Object.values(angleInputs)].forEach(input => {
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleSolve();
            }
        });

        // Clear computed state when user modifies
        input.addEventListener('input', () => {
            input.classList.remove('computed');
        });
    });

    // Sticky header scroll effect

    window.addEventListener('scroll', () => {
        const scrollY = window.scrollY;
        if (scrollY > 10) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }

    }, { passive: true });

    // Resize handler
    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            dpr = window.devicePixelRatio || 1;
            if (!resultsSection.classList.contains('hidden')) {
                if (currentSolutions.length) drawTriangle(currentSolutions[Number(solutionSelect.value)].solution);
            }
        }, 150);
    });

    // Initial setup
    resizeCanvas();

})();
