/**
 * TriSolve — Triangle Solver Engine
 * 
 * Solves triangles using:
 * - Law of Cosines: c² = a² + b² − 2ab·cos(C)
 * - Law of Sines:   a/sin(A) = b/sin(B) = c/sin(C)
 * 
 * Supported cases: SSS, SAS, ASA, AAS, SSA
 * Convention: side a is opposite angle A, etc.
 */

const TriangleSolver = (() => {
    const DEG2RAD = Math.PI / 180;
    const RAD2DEG = 180 / Math.PI;
    const EPSILON = 1e-9;

    /**
     * Round to specified decimal places
     */
    function round(val, places = 6) {
        const factor = Math.pow(10, places);
        return Math.round(val * factor) / factor;
    }

    /**
     * Check if a value is a valid positive number
     */
    function isValid(v) {
        return v !== null && v !== undefined && !isNaN(v) && v > 0;
    }

    /**
     * Check if an angle is valid (0 < angle < 180)
     */
    function isValidAngle(v) {
        return isValid(v) && v < 180;
    }

    /**
     * Use Law of Cosines to find a side given two sides and the included angle.
     * c² = a² + b² − 2ab·cos(C)
     */
    function lawOfCosinesSide(a, b, C_deg) {
        const C = C_deg * DEG2RAD;
        return Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(C));
    }

    /**
     * Use Law of Cosines to find an angle given three sides.
     * C = arccos((a² + b² − c²) / (2ab))
     */
    function lawOfCosinesAngle(a, b, c) {
        const cosC = (a * a + b * b - c * c) / (2 * a * b);
        if (cosC < -1 - EPSILON || cosC > 1 + EPSILON) return null;
        return Math.acos(Math.max(-1, Math.min(1, cosC))) * RAD2DEG;
    }

    /**
     * Use Law of Sines to find a side.
     * b = a * sin(B) / sin(A)
     */
    function lawOfSinesSide(a, A_deg, B_deg) {
        const A = A_deg * DEG2RAD;
        const B = B_deg * DEG2RAD;
        if (Math.abs(Math.sin(A)) < EPSILON) return null;
        return a * Math.sin(B) / Math.sin(A);
    }

    /**
     * Use Law of Sines to find an angle.
     * sin(B) = b * sin(A) / a
     */
    function lawOfSinesAngle(a, A_deg, b) {
        const A = A_deg * DEG2RAD;
        const sinB = b * Math.sin(A) / a;
        if (sinB < -1 - EPSILON || sinB > 1 + EPSILON) return null;
        return Math.asin(Math.max(-1, Math.min(1, sinB))) * RAD2DEG;
    }

    /**
     * Validate that three sides can form a triangle (triangle inequality).
     */
    function validateTriangleInequality(a, b, c) {
        return (a + b > c + EPSILON) && (a + c > b + EPSILON) && (b + c > a + EPSILON);
    }

    /**
     * Determine triangle type from sides and angles.
     */
    function classifyTriangle(a, b, c, A, B, C) {
        const types = [];

        // By angles
        const maxAngle = Math.max(A, B, C);
        if (Math.abs(maxAngle - 90) < 0.01) {
            types.push('Right');
        } else if (maxAngle > 90) {
            types.push('Obtuse');
        } else {
            types.push('Acute');
        }

        // By sides
        const sides = [round(a, 2), round(b, 2), round(c, 2)];
        const uniqueSides = new Set(sides).size;
        if (uniqueSides === 1) {
            types.push('Equilateral');
        } else if (uniqueSides === 2) {
            types.push('Isosceles');
        } else {
            types.push('Scalene');
        }

        return types.join(' ');
    }

    /**
     * Compute additional properties of the triangle.
     */
    function computeProperties(a, b, c, A, B, C) {
        const perimeter = a + b + c;
        const s = perimeter / 2; // semi-perimeter
        const area = Math.sqrt(s * (s - a) * (s - b) * (s - c)); // Heron's formula
        const heightA = (2 * area) / a;
        const inradius = area / s;
        const circumradius = a / (2 * Math.sin(A * DEG2RAD));
        const type = classifyTriangle(a, b, c, A, B, C);

        return {
            perimeter: round(perimeter, 4),
            area: round(area, 4),
            height: round(heightA, 4),
            inradius: round(inradius, 4),
            circumradius: round(circumradius, 4),
            type
        };
    }

    /**
     * Main solver function.
     * 
     * @param {Object} input - { a, b, c, A, B, C } where any can be null
     * @returns {Object} { solution: {a, b, c, A, B, C}, computed: Set, method: string, properties: Object }
     * @throws {Error} if the triangle can't be solved
     */
    function solveCore(input) {
        let { a, b, c, A, B, C } = input;
        const computed = new Set(); // track which values were computed
        let method = '';

        // Count known values
        const knownSides = [isValid(a), isValid(b), isValid(c)];
        const knownAngles = [isValidAngle(A), isValidAngle(B), isValidAngle(C)];
        const numSides = knownSides.filter(Boolean).length;
        const numAngles = knownAngles.filter(Boolean).length;
        const totalKnown = numSides + numAngles;

        if (totalKnown < 3) {
            throw new Error('Need at least 3 values (sides or angles) to solve a triangle.');
        }

        if (numAngles === 3 && numSides === 0) {
            throw new Error('Cannot solve with only 3 angles — at least one side is needed to determine the size.');
        }

        // Validate known angles
        const knownAngleSum = (isValidAngle(A) ? A : 0) + (isValidAngle(B) ? B : 0) + (isValidAngle(C) ? C : 0);
        if (numAngles >= 2 && knownAngleSum >= 180) {
            throw new Error('The sum of the given angles must be less than 180°.');
        }

        // CASE: SSS — three sides known
        if (numSides === 3 && numAngles === 0) {
            if (!validateTriangleInequality(a, b, c)) {
                throw new Error('These sides do not satisfy the triangle inequality (a + b > c for all combinations).');
            }

            A = lawOfCosinesAngle(b, c, a);
            B = lawOfCosinesAngle(a, c, b);
            C = 180 - A - B;
            computed.add('A').add('B').add('C');
            method = 'SSS — Law of Cosines';
        }

        // CASE: SAS — two sides and the included angle
        else if (numSides === 2 && numAngles === 1) {
            // Determine which SAS case
            if (isValid(a) && isValid(b) && isValidAngle(C)) {
                c = lawOfCosinesSide(a, b, C);
                A = lawOfCosinesAngle(b, c, a);
                B = 180 - A - C;
                computed.add('c').add('A').add('B');
                method = 'SAS — Law of Cosines';
            } else if (isValid(a) && isValid(c) && isValidAngle(B)) {
                b = lawOfCosinesSide(a, c, B);
                A = lawOfCosinesAngle(b, c, a);
                C = 180 - A - B;
                computed.add('b').add('A').add('C');
                method = 'SAS — Law of Cosines';
            } else if (isValid(b) && isValid(c) && isValidAngle(A)) {
                a = lawOfCosinesSide(b, c, A);
                B = lawOfCosinesAngle(a, c, b);
                C = 180 - A - B;
                computed.add('a').add('B').add('C');
                method = 'SAS — Law of Cosines';
            }
            // SSA cases (ambiguous case)
            else if (isValid(a) && isValid(b) && isValidAngle(A)) {
                // SSA: know a, b, A — find B
                const B_val = lawOfSinesAngle(a, A, b);
                if (B_val === null) throw new Error('No valid triangle exists with these values (SSA: impossible case).');
                B = B_val;
                C = 180 - A - B;
                if (C <= 0) throw new Error('No valid triangle exists — computed angle C is not positive.');
                c = lawOfSinesSide(a, A, C);
                computed.add('B').add('C').add('c');
                method = 'SSA — Law of Sines (ambiguous case)';
            } else if (isValid(a) && isValid(b) && isValidAngle(B)) {
                const A_val = lawOfSinesAngle(b, B, a);
                if (A_val === null) throw new Error('No valid triangle exists with these values (SSA: impossible case).');
                A = A_val;
                C = 180 - A - B;
                if (C <= 0) throw new Error('No valid triangle exists — computed angle C is not positive.');
                c = lawOfSinesSide(a, A, C);
                computed.add('A').add('C').add('c');
                method = 'SSA — Law of Sines (ambiguous case)';
            } else if (isValid(a) && isValid(c) && isValidAngle(A)) {
                const C_val = lawOfSinesAngle(a, A, c);
                if (C_val === null) throw new Error('No valid triangle exists with these values (SSA: impossible case).');
                C = C_val;
                B = 180 - A - C;
                if (B <= 0) throw new Error('No valid triangle exists — computed angle B is not positive.');
                b = lawOfSinesSide(a, A, B);
                computed.add('C').add('B').add('b');
                method = 'SSA — Law of Sines (ambiguous case)';
            } else if (isValid(a) && isValid(c) && isValidAngle(C)) {
                const A_val = lawOfSinesAngle(c, C, a);
                if (A_val === null) throw new Error('No valid triangle exists with these values (SSA: impossible case).');
                A = A_val;
                B = 180 - A - C;
                if (B <= 0) throw new Error('No valid triangle exists — computed angle B is not positive.');
                b = lawOfSinesSide(a, A, B);
                computed.add('A').add('B').add('b');
                method = 'SSA — Law of Sines (ambiguous case)';
            } else if (isValid(b) && isValid(c) && isValidAngle(B)) {
                const C_val = lawOfSinesAngle(b, B, c);
                if (C_val === null) throw new Error('No valid triangle exists with these values (SSA: impossible case).');
                C = C_val;
                A = 180 - B - C;
                if (A <= 0) throw new Error('No valid triangle exists — computed angle A is not positive.');
                a = lawOfSinesSide(b, B, A);
                computed.add('C').add('A').add('a');
                method = 'SSA — Law of Sines (ambiguous case)';
            } else if (isValid(b) && isValid(c) && isValidAngle(C)) {
                const B_val = lawOfSinesAngle(c, C, b);
                if (B_val === null) throw new Error('No valid triangle exists with these values (SSA: impossible case).');
                B = B_val;
                A = 180 - B - C;
                if (A <= 0) throw new Error('No valid triangle exists — computed angle A is not positive.');
                a = lawOfSinesSide(b, B, A);
                computed.add('B').add('A').add('a');
                method = 'SSA — Law of Sines (ambiguous case)';
            }
        }

        // CASE: ASA — two angles and the included side
        else if (numAngles === 2 && numSides === 1) {
            // First, find the third angle
            if (!isValidAngle(A)) { A = 180 - B - C; computed.add('A'); }
            else if (!isValidAngle(B)) { B = 180 - A - C; computed.add('B'); }
            else if (!isValidAngle(C)) { C = 180 - A - B; computed.add('C'); }

            if (A <= 0 || B <= 0 || C <= 0) {
                throw new Error('Invalid triangle — one or more angles are not positive.');
            }

            // Now we have all angles and one side — use Law of Sines
            if (isValid(a)) {
                if (!isValid(b)) { b = lawOfSinesSide(a, A, B); computed.add('b'); }
                if (!isValid(c)) { c = lawOfSinesSide(a, A, C); computed.add('c'); }
                method = 'AAS/ASA — Law of Sines';
            } else if (isValid(b)) {
                if (!isValid(a)) { a = lawOfSinesSide(b, B, A); computed.add('a'); }
                if (!isValid(c)) { c = lawOfSinesSide(b, B, C); computed.add('c'); }
                method = 'AAS/ASA — Law of Sines';
            } else if (isValid(c)) {
                if (!isValid(a)) { a = lawOfSinesSide(c, C, A); computed.add('a'); }
                if (!isValid(b)) { b = lawOfSinesSide(c, C, B); computed.add('b'); }
                method = 'AAS/ASA — Law of Sines';
            }
        }

        // CASE: Over-determined (more than 3 values given)
        else if (totalKnown > 3) {
            // Try to solve with what we have, prioritize sides
            if (numSides === 3) {
                if (!validateTriangleInequality(a, b, c)) {
                    throw new Error('These sides do not satisfy the triangle inequality.');
                }
                if (!isValidAngle(A)) { A = lawOfCosinesAngle(b, c, a); computed.add('A'); }
                if (!isValidAngle(B)) { B = lawOfCosinesAngle(a, c, b); computed.add('B'); }
                if (!isValidAngle(C)) { C = 180 - A - B; computed.add('C'); }
                method = 'Over-determined — Law of Cosines';
            } else {
                // Find missing angle first
                if (numAngles >= 2) {
                    if (!isValidAngle(A)) { A = 180 - B - C; computed.add('A'); }
                    else if (!isValidAngle(B)) { B = 180 - A - C; computed.add('B'); }
                    else if (!isValidAngle(C)) { C = 180 - A - B; computed.add('C'); }
                }
                // Find missing sides
                if (isValid(a) && isValidAngle(A)) {
                    if (!isValid(b) && isValidAngle(B)) { b = lawOfSinesSide(a, A, B); computed.add('b'); }
                    if (!isValid(c) && isValidAngle(C)) { c = lawOfSinesSide(a, A, C); computed.add('c'); }
                } else if (isValid(b) && isValidAngle(B)) {
                    if (!isValid(a) && isValidAngle(A)) { a = lawOfSinesSide(b, B, A); computed.add('a'); }
                    if (!isValid(c) && isValidAngle(C)) { c = lawOfSinesSide(b, B, C); computed.add('c'); }
                } else if (isValid(c) && isValidAngle(C)) {
                    if (!isValid(a) && isValidAngle(A)) { a = lawOfSinesSide(c, C, A); computed.add('a'); }
                    if (!isValid(b) && isValidAngle(B)) { b = lawOfSinesSide(c, C, B); computed.add('b'); }
                }
                // Find remaining angles if we now have 3 sides
                if (isValid(a) && isValid(b) && isValid(c)) {
                    if (!isValidAngle(A)) { A = lawOfCosinesAngle(b, c, a); computed.add('A'); }
                    if (!isValidAngle(B)) { B = lawOfCosinesAngle(a, c, b); computed.add('B'); }
                    if (!isValidAngle(C)) { C = 180 - A - B; computed.add('C'); }
                }
                method = 'Over-determined — Mixed methods';
            }
        }

        // Validate final solution
        if (!isValid(a) || !isValid(b) || !isValid(c) ||
            !isValidAngle(A) || !isValidAngle(B) || !isValidAngle(C)) {
            throw new Error('Could not solve the triangle with the given values. Please check your inputs.');
        }

        const angleSum = A + B + C;
        if (Math.abs(angleSum - 180) > 0.1) {
            throw new Error(`Invalid solution — angles sum to ${round(angleSum, 2)}° instead of 180°.`);
        }

        const properties = computeProperties(a, b, c, A, B, C);

        // Round final values
        a = round(a, 4);
        b = round(b, 4);
        c = round(c, 4);
        A = round(A, 4);
        B = round(B, 4);
        C = round(C, 4);

        return {
            solution: { a, b, c, A, B, C },
            computed,
            method,
            properties
        };
    }

    function solve(input) {
        const keys = ['a', 'b', 'c', 'A', 'B', 'C'];
        const known = keys.filter(key => input[key] !== null && input[key] !== undefined);
        for (const key of known) {
            const value = input[key];
            if (!Number.isFinite(value) || value <= 0 || (key === key.toUpperCase() && value >= 180)) {
                throw new Error('Sides must be positive and angles must be between 0° and 180°.');
            }
        }

        function candidates(values) {
            const result = solveCore(values);
            const solutions = [result];
            const sides = ['a', 'b', 'c'].filter(key => values[key] != null);
            const angles = ['A', 'B', 'C'].filter(key => values[key] != null);
            if (sides.length === 2 && angles.length === 1) {
                const opposite = angles[0].toLowerCase();
                if (sides.includes(opposite)) {
                    const other = sides.find(key => key !== opposite).toUpperCase();
                    const alternate = 180 - result.solution[other];
                    if (Math.abs(alternate - result.solution[other]) > 0.0001 &&
                        alternate + values[angles[0]] < 180) {
                        const alternateResult = solveCore({
                            [opposite]: values[opposite],
                            [angles[0]]: values[angles[0]],
                            [other]: alternate
                        });
                        alternateResult.computed = new Set(keys.filter(key => values[key] == null));
                        alternateResult.method = result.method;
                        solutions.push(alternateResult);
                    }
                }
            }
            return solutions;
        }

        if (known.length <= 3) {
            const [result, ...alternatives] = candidates(input);
            return { ...result, alternatives };
        }

        // Find a consistent triangle from a sufficient subset of the supplied values.
        for (let i = 0; i < known.length - 2; i++) {
            for (let j = i + 1; j < known.length - 1; j++) {
                for (let k = j + 1; k < known.length; k++) {
                    const subset = Object.fromEntries([known[i], known[j], known[k]].map(key => [key, input[key]]));
                    let results;
                    try { results = candidates(subset); } catch { continue; }
                    const matching = results.filter(result => known.every(key => {
                        const actual = result.solution[key];
                        const tolerance = key === key.toUpperCase() ? 0.001 : Math.max(0.0001, Math.abs(input[key]) * 0.00001);
                        return Math.abs(actual - input[key]) <= tolerance;
                    }));
                    if (matching.length) {
                        const [result, ...alternatives] = matching;
                        result.computed = new Set(keys.filter(key => input[key] == null));
                        return { ...result, alternatives };
                    }
                }
            }
        }
        throw new Error('The supplied values do not describe a consistent triangle.');
    }

    return { solve, round };
})();
