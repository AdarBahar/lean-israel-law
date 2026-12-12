import IlLaw.Rules
open IlLaw.Rules
example : childAllowance 0 false = 0 := by decide +kernel
example : childAllowance 0 true = 0 := by decide +kernel
example : childAllowance 1 false = 173 := by decide +kernel
example : childAllowance 1 true = 173 := by decide +kernel
example : childAllowance 2 false = 392 := by decide +kernel
example : childAllowance 2 true = 392 := by decide +kernel
example : childAllowance 3 false = 611 := by decide +kernel
example : childAllowance 3 true = 724 := by decide +kernel
example : childAllowance 4 false = 830 := by decide +kernel
example : childAllowance 4 true = 1056 := by decide +kernel
example : childAllowance 5 false = 1003 := by decide +kernel
example : childAllowance 5 true = 1229 := by decide +kernel
example : childAllowance 6 false = 1176 := by decide +kernel
example : childAllowance 6 true = 1402 := by decide +kernel
example : childAllowance 7 false = 1349 := by decide +kernel
example : childAllowance 7 true = 1575 := by decide +kernel
example : childAllowance 8 false = 1522 := by decide +kernel
example : childAllowance 8 true = 1748 := by decide +kernel
example : childAllowance 9 false = 1695 := by decide +kernel
example : childAllowance 9 true = 1921 := by decide +kernel
example : childAllowance 10 false = 1868 := by decide +kernel
example : childAllowance 10 true = 2094 := by decide +kernel
example : childAllowance 11 false = 2041 := by decide +kernel
example : childAllowance 11 true = 2267 := by decide +kernel
example : childAllowance 12 false = 2214 := by decide +kernel
example : childAllowance 12 true = 2440 := by decide +kernel
example : childAllowance 13 false = 2387 := by decide +kernel
example : childAllowance 13 true = 2613 := by decide +kernel
example : childAllowance 14 false = 2560 := by decide +kernel
example : childAllowance 14 true = 2786 := by decide +kernel
example : childAllowance 15 false = 2733 := by decide +kernel
example : childAllowance 15 true = 2959 := by decide +kernel
example : childAllowance 16 false = 2906 := by decide +kernel
example : childAllowance 16 true = 3132 := by decide +kernel
example : childAllowance 17 false = 3079 := by decide +kernel
example : childAllowance 17 true = 3305 := by decide +kernel
example : childAllowance 18 false = 3252 := by decide +kernel
example : childAllowance 18 true = 3478 := by decide +kernel
example : childAllowance 19 false = 3425 := by decide +kernel
example : childAllowance 19 true = 3651 := by decide +kernel
example : childAllowance 20 false = 3598 := by decide +kernel
example : childAllowance 20 true = 3824 := by decide +kernel
example : childAllowance 21 false = 3771 := by decide +kernel
example : childAllowance 21 true = 3997 := by decide +kernel
example : childAllowance 22 false = 3944 := by decide +kernel
example : childAllowance 22 true = 4170 := by decide +kernel
example : childAllowance 23 false = 4117 := by decide +kernel
example : childAllowance 23 true = 4343 := by decide +kernel
example : childAllowance 24 false = 4290 := by decide +kernel
example : childAllowance 24 true = 4516 := by decide +kernel
example : childAllowance 25 false = 4463 := by decide +kernel
example : childAllowance 25 true = 4689 := by decide +kernel
example : childAllowance 26 false = 4636 := by decide +kernel
example : childAllowance 26 true = 4862 := by decide +kernel
example : childAllowance 27 false = 4809 := by decide +kernel
example : childAllowance 27 true = 5035 := by decide +kernel
example : childAllowance 28 false = 4982 := by decide +kernel
example : childAllowance 28 true = 5208 := by decide +kernel
example : childAllowance 29 false = 5155 := by decide +kernel
example : childAllowance 29 true = 5381 := by decide +kernel
example : childAllowance 30 false = 5328 := by decide +kernel
example : childAllowance 30 true = 5554 := by decide +kernel
example : seniorityPct 0 = 0 := by decide +kernel
example : seniorityPct 1 = 2 := by decide +kernel
example : seniorityPct 2 = 4 := by decide +kernel
example : seniorityPct 3 = 6 := by decide +kernel
example : seniorityPct 4 = 8 := by decide +kernel
example : seniorityPct 5 = 10 := by decide +kernel
example : seniorityPct 6 = 12 := by decide +kernel
example : seniorityPct 7 = 14 := by decide +kernel
example : seniorityPct 8 = 16 := by decide +kernel
example : seniorityPct 9 = 18 := by decide +kernel
example : seniorityPct 10 = 20 := by decide +kernel
example : seniorityPct 11 = 22 := by decide +kernel
example : seniorityPct 12 = 24 := by decide +kernel
example : seniorityPct 13 = 26 := by decide +kernel
example : seniorityPct 14 = 28 := by decide +kernel
example : seniorityPct 15 = 30 := by decide +kernel
example : seniorityPct 16 = 32 := by decide +kernel
example : seniorityPct 17 = 34 := by decide +kernel
example : seniorityPct 18 = 36 := by decide +kernel
example : seniorityPct 19 = 38 := by decide +kernel
example : seniorityPct 20 = 40 := by decide +kernel
example : seniorityPct 21 = 42 := by decide +kernel
example : seniorityPct 22 = 44 := by decide +kernel
example : seniorityPct 23 = 46 := by decide +kernel
example : seniorityPct 24 = 48 := by decide +kernel
example : seniorityPct 25 = 50 := by decide +kernel
example : residentQuarters false = 9 := by decide +kernel
example : annualCredit false = 6534 := by decide +kernel
example : coupleSupport false false 0 = 2855 := by decide +kernel
example : coupleRate false 0 = 2855 := by decide +kernel
example : coupleSupport false false 1 = 3115 := by decide +kernel
example : coupleRate false 1 = 3115 := by decide +kernel
example : coupleSupport false false 2 = 3478 := by decide +kernel
example : coupleRate false 2 = 3478 := by decide +kernel
example : coupleSupport false true 0 = 3893 := by decide +kernel
example : coupleSupport false true 1 = 4516 := by decide +kernel
example : coupleSupport false true 2 = 5139 := by decide +kernel
example : residentQuarters true = 11 := by decide +kernel
example : annualCredit true = 7986 := by decide +kernel
example : coupleSupport true false 0 = 3893 := by decide +kernel
example : coupleSupport true false 1 = 4516 := by decide +kernel
example : coupleSupport true false 2 = 5139 := by decide +kernel
example : coupleSupport true true 0 = 3893 := by decide +kernel
example : coupleRate true 0 = 3893 := by decide +kernel
example : coupleSupport true true 1 = 4516 := by decide +kernel
example : coupleRate true 1 = 4516 := by decide +kernel
example : coupleSupport true true 2 = 5139 := by decide +kernel
example : coupleRate true 2 = 5139 := by decide +kernel
