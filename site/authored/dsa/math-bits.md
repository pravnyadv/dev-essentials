# algorithms/math/bits | top
Numbers are stored as a row of bits, each 0 or 1. A bit is "set" when it is 1 and "clear" when it is 0. Bit 0 is the rightmost one. The operators used below, shown on 5 (`0101`) and 3 (`0011`):

| Operator | Meaning | Example |
| --- | --- | --- |
| `a & b` | 1 only where both have a 1 | `0101 & 0011 = 0001` |
| `a \| b` | 1 where either has a 1 | `0101 \| 0011 = 0111` |
| `a ^ b` | 1 where they differ | `0101 ^ 0011 = 0110` |
| `~a` | flips every bit | `~5 = -6` |
| `a << n` | slides bits left n places (times 2^n) | `5 << 1 = 10` |
| `a >> n` | slides bits right n places (drops the low bits) | `5 >> 1 = 2` |

JavaScript runs these on 32-bit signed integers, so everything here is only exact for values that fit in 32 bits. Keep numbers below 2^30 in the shifting examples (Multiply, Count Bits of a Number), because larger inputs overflow or make those loops never stop.

# algorithms/math/bits | after Overview
Get, set and clear applied to 5, written in 4 bits (`0101`), so the effect of each mask can be read bit by bit:

| Operation | Expression | In binary | Result |
| --- | --- | --- | --- |
| Get bit 2 | (5 >> 2) & 1 | 0001 & 0001 | 1 |
| Get bit 1 | (5 >> 1) & 1 | 0010 & 0001 | 0 |
| Set bit 1 | 5 OR (1 << 1) | 0101 OR 0010 | 0111 = 7 |
| Clear bit 2 | 5 & ~(1 << 2) | 0101 & 1011 | 0001 = 1 |
| Clear bit 0 | 5 & ~(1 << 0) | 0101 & 1110 | 0100 = 4 |

# algorithms/math/bits | before Code
Worked with x = 3: 19 = 2^4 + 2^1 + 2^0, so 3 * 19 = (3 << 4) + (3 << 1) + 3 = 48 + 6 + 3 = 57.

# algorithms/math/is-power-of-two | before Code
Subtracting 1 turns the lowest 1 bit into 0 and turns every 0 below it into 1 (like 1000 - 1 = 0111). Everything above that bit is untouched, so `n & (n - 1)` cancels exactly the lowest set bit and keeps the rest. For 12 (`01100`), n - 1 is `01011`, and the AND leaves `01000`: one bit still set, so 12 is not a power of two. If the number had only one set bit, nothing is left. Computed for 8 numbers (5-bit binary):

| n | Binary n | Binary n - 1 | n AND n-1 | Power of two? |
| --- | --- | --- | --- | --- |
| 1 | 00001 | 00000 | 00000 | yes |
| 2 | 00010 | 00001 | 00000 | yes |
| 3 | 00011 | 00010 | 00010 | no |
| 4 | 00100 | 00011 | 00000 | yes |
| 6 | 00110 | 00101 | 00100 | no |
| 8 | 01000 | 00111 | 00000 | yes |
| 12 | 01100 | 01011 | 01000 | no |
| 16 | 10000 | 01111 | 00000 | yes |

Every power of two has exactly one bit set. The reverse is almost true: the only number with one bit set that is not a power of two is the most negative signed value (-128 in 8 bits, `10000000`). That is why the code first rejects anything below 1. Both versions also assume a whole number, and the bitwise one only sees the low 32 bits, so it is reliable only below 2^31. The division version has no such limit.

# algorithms/math/euclidean-algorithm | before Code
Trace of the recursive code on 1071 and 462, the pair from the animation above. Each call keeps the pair that has the same GCD but smaller numbers.

| Step | Call made | What happens |
| --- | --- | --- |
| 1 | euclideanAlgorithm(1071, 462) | 1071 % 462 = 147, so call (462, 147) |
| 2 | euclideanAlgorithm(462, 147) | 462 % 147 = 21, so call (147, 21) |
| 3 | euclideanAlgorithm(147, 21) | 147 % 21 = 0, so call (21, 0) |
| 4 | euclideanAlgorithm(21, 0) | b is 0, returns 21 |

`a % b` is the remainder after dividing a by b, which is what is left of a after subtracting b as many times as possible (1071 minus two 462s leaves 147). So replacing (a, b) by (b, a % b) is the same step as repeated subtraction, done at once. The modulo version takes 3 divisions here (4 calls, the last one just returns). The subtraction version (the iterative code) reaches the same answer 21 but needs 11 subtractions on this pair (2, then 3, then 6, until both numbers are 21), because one a % b does a whole run of subtractions at once.

# algorithms/math/primality-test | before Code
Trial division, as in the code, stops at the square root because any factor above it pairs with one below it. Divisors tried after the even check:

| Number | Square root | Divisors tried | Verdict |
| --- | --- | --- | --- |
| 97 | 9.85 | 3, 5, 7, 9 | prime: no divisor found |
| 91 | 9.54 | 3 (remainder 1), 5 (remainder 1), 7 (divides evenly) | composite: 91 = 7 * 13 |
| 25 | 5.00 | 3 (remainder 1), 5 (divides evenly) | composite: 25 = 5 * 5, the limit is included because a square's own root can be the divisor |

Why the square root limit matters, with prime inputs (the worst case, since nothing stops the loop early). Divisions counted by running the loop:

| n (prime) | Divisors to test one by one (2 to n - 1) | Divisors the code tests |
| --- | --- | --- |
| 97 | 95 | 4 |
| 7,919 | 7,917 | 43 |
| 1,000,003 | 1,000,001 | 499 |

Trial division is simple but slow on big inputs: its work grows with the square root of n, which is exponential in the number of digits. The "polynomial" tests mentioned above (AKS, Miller-Rabin) are different algorithms, and real cryptography uses those, not trial division.

# algorithms/math/sieve-of-eratosthenes | before Code
Sieve up to 30, starting each pass at p * p as in the code. After each pass, the numbers still unmarked:

| Pass | Still unmarked | Newly crossed out |
| --- | --- | --- |
| start | 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 | none |
| p = 2 | 2 3 5 7 9 11 13 15 17 19 21 23 25 27 29 | 4 6 8 10 12 14 16 18 20 22 24 26 28 30 |
| p = 3 | 2 3 5 7 11 13 17 19 23 25 29 | 9 15 21 27 |
| p = 5 | 2 3 5 7 11 13 17 19 23 29 | 25 |

Next candidate is 7, and 7 * 7 = 49 is already above 30, so no further numbers get crossed out. The 10 survivors are the primes up to 30: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29.

# algorithms/math/fast-powering | before Code
Trace for 2^13. Calls go down by halving the power, and the answers are multiplied on the way back up. The table lists calls in the order they finish:

| Order finished | Call | Result |
| --- | --- | --- |
| 1 | fastPowering(2, 0) | returns 1 |
| 2 | fastPowering(2, 1) | odd: 1 * 1 * 2 = 2 |
| 3 | fastPowering(2, 3) | odd: 2 * 2 * 2 = 8 |
| 4 | fastPowering(2, 6) | even: 8 * 8 = 64 |
| 5 | fastPowering(2, 13) | odd: 64 * 64 * 2 = 8192 |

Multiplications done, counted from the code (an odd power costs 2, an even power costs 1), against multiplying the base by itself one factor at a time (power - 1):

| Power | One factor at a time | fastPowering |
| --- | --- | --- |
| 10 | 9 | 6 |
| 100 | 99 | 10 |
| 1,000 | 999 | 16 |
| 1,000,000 | 999,999 | 27 |


# algorithms/math/bits | before Code
Note on the Is Power of Two section above: the trick has one hole: `0 & (0 - 1)` is `0 & -1`, which is `0`, so the code above also says `0` is a power of two. Real code checks `number > 0` first, as the Is a power of two lesson does: `number > 0 && (number & (number - 1)) === 0`.

# algorithms/math/bits | before Code
Background on the circuit: [Adder (electronics) on Wikipedia](https://en.wikipedia.org/wiki/Adder_(electronics)).

# algorithms/math/bits | before Code
Notes on the sections above.

On isPositive: negative numbers are stored in two's complement (explained under Switch Sign), so -1 in 4 bits is `1111` and its leftmost bit is 1. For real 32-bit numbers the code reads bit 31 with `(number >> 31) & 1`.

On Switch Sign, worked in 4 bits: 3 is `0011`. Invert every bit to get `1100`, add 1 to get `1101`, which is -3 in the table. Doing it again on `1101`: invert to `0010`, add 1 to get `0011`, back to 3.

On Count Bits to Flip One Number to Another: `0101 ^ 0001 = 0100`. XOR puts a 1 wherever the two numbers differ, and counting those 1s (see Count Set Bits) gives the answer, 1.

On Count Bits of a Number, the trace for 5: `1 << 0` = 1, `1 << 1` = 2 and `1 << 2` = 4 are all at most 5, so the counter reaches 3. `1 << 3` = 8 is bigger than 5, so the loop stops and returns 3. (The "four times" in the text above counts the shift to 16 that never happens.)

# algorithms/math/sieve-of-eratosthenes | after How it works
Note: the array runs from 0 to `n`, so the survivors are the primes up to and including `n`. Sieving up to 7 returns 2, 3, 5 and 7.

# algorithms/math/fast-powering | after Complexity
A note on the letters. The page calls the power `b`, `n`, `Y` and `power` in different places. They all mean the same number: the exponent. The size of the base does not matter here. The cost is counted in multiplications, and it depends only on the exponent: about `power - 1` for the one-at-a-time method, and about `log2(power)` to `2 * log2(power)` for fast powering.

# algorithms/math/fast-powering | after Fast Power Algorithm
The code works for whole-number powers of 0 or more. A negative power never reaches 0 and recurses until the stack overflows. For a negative power, compute `1 / fastPowering(base, -power)` instead.

# algorithms/math/bits | learn
```quiz
What is 5 XOR 3? | 7 ; 6 ; 2 ; 1 | 1 | 0101 and 0011 differ in the bits worth 4 and 2, and 4 plus 2 is 6. XOR sets a bit where the inputs differ.
Why does n AND (n - 1) clear the lowest set bit of n? | It rotates the bits of n to the right ; It masks n with its two's complement ; It turns the lowest set bit off and the zeros below on ; It divides n by its lowest power of two | 2 | For 1000, n minus one is 0111, so the lowest set bit becomes zero and the zeros below become ones. Everything above stays the same, so the AND cancels exactly that bit.
Which expression multiplies x by 19 using shifts and adds? | (x << 4) + (x << 1) + x ; (x << 5) - x ; (x << 19) on its own ; (x << 4) + (x << 2) + x | 0 | 19 is 2 to the 4 plus 2 to the 1 plus 2 to the 0. Shifting by each of those gives the three partial products.
```
```interview
How do the bit operators work and what do they cost? | AND keeps a one only where both numbers have one, OR keeps a one where either has one, and XOR keeps a one where they differ. Shifting left by k multiplies by 2 to the k, and shifting right divides by 2 and drops the remainder. Each of these is a constant-time operation on a fixed number of bits. In JavaScript they run on 32-bit signed integers, so the values must fit in 32 bits.
Why check for even with a mask instead of the remainder operator? | The lowest bit is one exactly for odd numbers, so the mask answers the question directly. It avoids a division, and the intent is clear once you know the binary form. The catch in JavaScript is that the mask works on the low 32 bits, so I only use it for integers that fit.
My bit trick says 0 is a power of two. What do I check? | I check the guard before the AND test. Zero has no set bit, so zero AND minus one is zero and the test passes. The fix is to reject anything below 1 first. The same guard removes the most negative signed value, which has one set bit but is not a power of two.
```
```resources
video | Learn these 10 Bitwise Tricks Or Regret Later | https://www.youtube.com/watch?v=LGrE0siZ-ZA | TLE Eliminators - by Priyansh | Common bitwise tricks with examples
article | Bit manipulation | https://cp-algorithms.com/algebra/bit-manipulation.html | cp-algorithms | Bit operators and common bit tricks
```

# algorithms/math/is-power-of-two | learn
```quiz
Why does n AND (n - 1) give zero for a power of two? | Powers of two have an even number of set bits ; A power of two has one set bit and subtracting one clears it ; The subtraction wraps around to the same value ; The AND keeps only the lowest bit of n | 1 | In 1000 the subtraction gives 0111, so no position holds a one in both numbers. The AND is therefore zero.
Why must the bitwise version reject 0 before the AND test? | Because 0 has no set bit, so the test says yes ; Because 0 would divide by two forever ; Because 0 is the smallest power of two ; Because the mask of 0 is all ones | 0 | Zero and minus one share no set position, so zero AND minus one is zero. Without the guard the function would call 0 a power of two.
What do the two versions cost? | O(n) divisions against O(log n) shifts ; O(log n) divisions against O(n) shifts ; O(log n) divisions against O(1) bit operations ; Both are O(1) with the same work | 2 | The loop halves the number each pass, so it runs about log2 of n times. The AND test finishes in one step.
```
```interview
How do you test whether a number is a power of two and what does it cost? | A power of two has exactly one set bit in binary, so I check that the number is at least 1 and that n AND n minus 1 is zero. That test is a constant number of operations. The other way divides by two until the number stops being even, which takes O(log n) steps. The lesson's code uses the division version and adds the bitwise one as the faster variant.
Why prefer the AND test over repeated division? | The AND test finishes in one step, while division loops about log2 of n times. It also reads clearly once you know that subtracting one flips the lowest set bit and the zeros below it. In JavaScript the bitwise test only sees 32 bits, so I keep it for values below 2 to the 31.
My power of two check returns true for 12. What do I check? | I check the subtraction and the guard. For 12, n minus one is 11, and the AND leaves 8, not 0, so the test should say no. If it says yes, the comparison or the mask is wrong, for example an OR where an AND belongs. I also confirm that 0 and the most negative value are rejected.
```
```resources
video | Power of Two - Check if a number is Power of Two | https://www.youtube.com/watch?v=I80Ovvi_nRU | Pepcoding | Bit manipulation check for powers of two
article | Bit manipulation | https://cp-algorithms.com/algebra/bit-manipulation.html | cp-algorithms | Bit operators and common bit tricks
```

# algorithms/math/euclidean-algorithm | learn
```quiz
How many modulo steps does the code take on 1071 and 462? | 4 ; 3 ; 11 ; 21 | 1 | 1071 modulo 462 is 147, 462 modulo 147 is 21, and 147 modulo 21 is 0. The last call only returns 21.
Why does replacing the pair with b and a modulo b keep the same GCD? | Because the remainder is always smaller than b ; Because a modulo b is always a divisor of a ; Because any common divisor of a and b also divides a modulo b ; Because the two numbers become equal after one step | 2 | a modulo b is a minus some multiple of b, so a common divisor of a and b divides it too. The pair shrinks without losing a common divisor.
Why does the subtraction version need 11 steps where modulo needs 3? | Subtraction makes the numbers grow before shrinking ; The subtraction code reverses the pair wrongly ; Modulo skips numbers that cannot divide ; Each subtraction removes the smaller number only once | 3 | Modulo removes the smaller number as many times as it fits in one step. Subtraction removes it once per pass.
```
```interview
How does the Euclidean algorithm work and what does it cost? | The GCD of two numbers does not change when I replace the larger by the remainder of dividing it by the smaller. So I replace the pair with b and a modulo b until b is zero, and the answer is the other number. Each step shrinks the pair, and the number of steps grows with the logarithm of the smaller input. The subtraction version does the same work one subtraction at a time.
Why use modulo instead of repeated subtraction? | Modulo removes the smaller number as many times as it fits in one step, while subtraction removes it once. On 1071 and 462 that is three modulo steps against eleven subtractions. Both give the same GCD, so for large inputs the modulo version is the one to use.
My GCD returns 0 for the pair 5 and 0. What do I check? | I check the base case. When b is zero the answer is a, so the pair 5 and 0 must return 5, and the pair 0 and 5 must also return 5 after one step. The iterative version returns whichever number is not zero. A guard that returns 0 when either input is zero is wrong for the pair 5 and 0.
```
```resources
video | GCD - Euclidean Algorithm (Method 1) | https://www.youtube.com/watch?v=yHwneN6zJmU | Neso Academy | Worked GCD examples using repeated division
article | Euclidean algorithm | https://cp-algorithms.com/algebra/euclid-algorithm.html | cp-algorithms | Algorithm, running time and extended version
```

# algorithms/math/primality-test | learn
```quiz
Why can trial division stop at the square root of n? | The root is the largest prime below n ; Divisors above the root are always even ; Any factor above the root pairs with one below it ; The loop counter would overflow there | 2 | A larger factor must pair with a smaller one, so if no factor up to the root exists there is none above it. The limit itself is included, since a square has its own root as a factor.
How many divisors does the code test for 1,000,003? | 1,000,001 ; 499 ; 1,000 ; 250 | 1 | The limit is the square root, about 1,000, and only odd divisors from 3 upward are tried. That gives 499 tests.
Why is trial division called exponential in the number of digits? | The root grows exponentially with the digit count ; The loop runs n times for every digit ; The divisor count doubles with each digit ; It factors the number before testing it | 0 | A number with d digits is about 10 to the d, and its root is about 10 to the d over 2. Each extra digit multiplies the work by about 3.
```
```interview
How does trial division work and what does it cost? | I test small divisors in turn, starting with 2 and then only the odd ones. Any factor above the square root pairs with a factor below it, so I can stop at the square root and still be sure. That makes the work grow with the square root of n, which is exponential in the number of digits. A prime near one million needs about 499 divisions.
Why do real systems use Miller-Rabin instead of trial division? | Trial division does about the square root of n divisions, and the square root of a 1,000 digit number is a 500 digit number. Miller-Rabin is polynomial in the number of digits, so it finishes quickly even for huge inputs. It answers whether a number is prime without giving its factors, which is what key generation needs.
My primality check says 9 is prime. What do I check? | I check the loop bounds. The limit is the square root of n and the comparison must include it, because a square has its own root as a factor. I also check that the loop starts at 3 and steps by 2 after the even test. Inputs 9 and 25 catch both mistakes at once.
```
```resources
video | Verify a Prime number - Trial division method | https://www.youtube.com/watch?v=7VPA-HjjUmU | mycodeschool | Trial division up to the square root
article | Primality tests | https://cp-algorithms.com/algebra/primality_tests.html | cp-algorithms | Trial division and probabilistic tests
```

# algorithms/math/sieve-of-eratosthenes | learn
```quiz
What is the time cost of the sieve? | O(n log n) ; O(n squared) ; O(n log log n) ; O(sqrt n) | 2 | Each prime p crosses out about n over p numbers, and the sum over primes is about n log log n. It is close to linear in practice.
Why start crossing out multiples at p times p instead of 2 times p? | It keeps the array shorter by one factor ; Every smaller multiple has a prime factor below p ; Multiples of p below p squared are not composite ; It avoids even numbers entirely | 1 | A multiple k times p with k below p has a prime factor below p, so an earlier pass already marked it. Starting at p squared skips that repeated work.
Sieving up to 30, which numbers remain? | 2, 3, 5, 7, 11, 13, 17, 19, 23, 27, 29 ; 2, 3, 5, 7, 11, 13, 17, 19, 23, 25 ; 2, 3, 5, 7, 11, 13, 17, 19, 23, 29 ; 2, 3, 5, 7, 9, 11, 13, 17, 19, 23, 29 | 2 | The last pass is p of 5, which removes 25. The next candidate is 7 and 49 is past 30, so ten numbers remain.
```
```interview
How does the sieve work and what does it cost? | I make a boolean array for 0 to n, set 0 and 1 to false, then walk the values upward. Each value still marked true is prime, and I mark all its multiples false, starting at its square. At the end the true positions are the primes. The cost is O(n log log n) time and O(n) space.
Why use the sieve instead of testing each number with trial division? | Trial division on every number up to n repeats the same divisions many times, and its total cost is about n times the square root of n. The sieve crosses out the multiples of each prime p starting at p squared, so some composites are crossed out more than once, but the total is only O(n log log n). For a list of primes up to a limit I use the sieve, and for a single large number I use a primality test.
My sieve marks 25 as prime up to 30. What do I check? | I check where the outer loop stops and what bound the inner loop uses. Multiples of 5 must be crossed out starting at 5 times 5, which is 25, so the outer loop has to reach 5 and the inner loop has to run up to 30. If either stops early, 25 survives. Printing the primes up to 30 should give exactly ten values, ending with 29.
```
```resources
video | L6. Sieve of Eratosthenes | https://www.youtube.com/watch?v=g5Fuxn_AvSk | take U forward | Sieve algorithm with code and time complexity
article | Sieve of Eratosthenes | https://cp-algorithms.com/algebra/sieve-of-eratosthenes.html | cp-algorithms | Algorithm, implementation and optimisations
```

# algorithms/math/fast-powering | learn
```quiz
How many multiplications does fastPowering(2, 13) make? | 12 ; 7 ; 13 ; 4 | 1 | The calls halve the power to 6, 3, 1 and 0. Odd powers cost two multiplications and the even one costs one, so the total is 7.
Why is the result reached in O(log n)? | It uses a table of precomputed powers ; It adds the base in a loop of its own ; It converts the exponent to binary each time ; Each call halves the exponent, so there are log2 of n levels | 3 | The exponent is divided by two at every step, so the chain of calls is as long as the number of bits in it. Squaring doubles the effect of each level.
What happens when the power is negative? | It recurses without end until the stack overflows ; It returns 1 for every base ; It returns the base unchanged ; It throws an error on the first call | 0 | Halving a negative power never reaches zero, so there is no base case to stop it. A negative power needs the reciprocal of the positive one.
```
```interview
How does fast powering work and what does it cost? | I split the power in half and square the result of the smaller call, so x to the n is x to the n over 2 squared. For an odd power I multiply by the base once more. Each call halves the exponent, so there are about log2 of n calls, and the cost drops from O(n) multiplications to O(log n). The recursion uses O(log n) stack space.
Why not just multiply the base n times? | Multiplying one factor at a time needs n minus one multiplications, so a power of a million needs 999,999 of them. Fast powering needs 27 for the same exponent. The gap grows with the exponent, so the naive loop stops being usable.
My fast power function hangs for a negative exponent. What do I check? | I check the base case. The code only stops when the power reaches zero, and halving a negative fraction never gets there, so the recursion never ends. I handle negative powers by computing the positive power and taking its reciprocal. A test with a power of minus two catches it.
```
```resources
video | L5. Power Exponentiation | https://www.youtube.com/watch?v=hFWckDXE-K8 | take U forward | Fast power by squaring the base and halving the exponent
article | Binary Exponentiation | https://cp-algorithms.com/algebra/binary-exp.html | cp-algorithms | Algorithm, code and applications
```
