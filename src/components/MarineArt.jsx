import React from 'react'

/**
 * Hand-drawn SVG residents of the sanctuary. Every creature is a flat vector
 * illustration with a two-stop gradient so it reads cleanly at card size and
 * still looks alive on a large hero card.
 */
export default function MarineArt({ kind, id = 'a', accent = '#48CAE4', accent2 = '#FF70A6', className = '' }) {
  const gid = `ma-${id}`
  const g = `url(#${gid})`
  const soft = 'rgba(255,255,255,0.42)'

  const shapes = {
    starfish: (
      <>
        <path
          d="M50 11 L61 37 L90 40 L68 59 L75 89 L50 72 L25 89 L32 59 L10 40 L39 37 Z"
          fill={g}
          stroke={g}
          strokeWidth="9"
          strokeLinejoin="round"
        />
        <circle cx="50" cy="52" r="6" fill={soft} />
        <circle cx="33" cy="40" r="2.4" fill="rgba(255,255,255,.6)" />
        <circle cx="67" cy="40" r="2.4" fill="rgba(255,255,255,.6)" />
        <circle cx="50" cy="78" r="2.4" fill="rgba(255,255,255,.6)" />
      </>
    ),
    clownfish: (
      <>
        <path d="M72 50 L97 32 L97 68 Z" fill={accent2} />
        <ellipse cx="46" cy="50" rx="31" ry="19" fill={g} />
        <ellipse cx="46" cy="34" rx="17" ry="7" fill={accent2} opacity=".55" />
        <ellipse cx="46" cy="66" rx="13" ry="6" fill={accent2} opacity=".4" />
        <path d="M36 33 q7 17 0 34" stroke="#fff" strokeWidth="6" fill="none" opacity=".82" strokeLinecap="round" />
        <path d="M56 32 q7 18 0 36" stroke="#fff" strokeWidth="6" fill="none" opacity=".82" strokeLinecap="round" />
        <circle cx="23" cy="46" r="4" fill="#0B132B" />
        <circle cx="24.5" cy="44.5" r="1.3" fill="#fff" />
      </>
    ),
    seaturtle: (
      <>
        <ellipse cx="20" cy="42" rx="12" ry="6.5" transform="rotate(28 20 42)" fill={accent2} />
        <ellipse cx="78" cy="38" rx="12" ry="6.5" transform="rotate(-28 78 38)" fill={accent2} />
        <ellipse cx="22" cy="82" rx="12" ry="6.5" transform="rotate(-22 22 82)" fill={accent2} />
        <ellipse cx="76" cy="84" rx="12" ry="6.5" transform="rotate(22 76 84)" fill={accent2} />
        <ellipse cx="48" cy="58" rx="30" ry="26" fill={g} />
        <ellipse cx="48" cy="58" rx="20.5" ry="17" fill="none" stroke={soft} strokeWidth="2.4" />
        <ellipse cx="48" cy="58" rx="9" ry="7.5" fill="none" stroke={soft} strokeWidth="2" />
        <circle cx="38" cy="27" r="12" fill={accent2} />
        <circle cx="33" cy="24.5" r="2.7" fill="#0B132B" />
      </>
    ),
    jellyfish: (
      <>
        <path d="M20 52 A30 30 0 0 1 80 52 Z" fill={g} />
        <path d="M20 52 q7 9 14 0 q7 9 14 0 q7 9 14 0 q7 9 14 0" fill={accent2} opacity=".5" />
        <path d="M32 56 q-7 14 3 22 q6 6 0 12" stroke={g} strokeWidth="4.5" fill="none" strokeLinecap="round" />
        <path d="M50 58 q-8 16 0 24 q6 7 0 12" stroke={g} strokeWidth="4.5" fill="none" strokeLinecap="round" />
        <path d="M68 56 q7 14 -3 22 q-6 6 0 12" stroke={g} strokeWidth="4.5" fill="none" strokeLinecap="round" />
        <circle cx="50" cy="36" r="9" fill="rgba(255,255,255,.28)" />
        <circle cx="50" cy="36" r="4" fill="rgba(255,255,255,.55)" />
      </>
    ),
    dolphin: (
      <>
        <path d="M10 72 C22 48 46 32 70 38 C84 42 90 52 87 60 C83 69 66 72 48 73 C31 74 16 78 10 72 Z" fill={g} />
        <path d="M49 33 L55 12 L66 33 Z" fill={accent2} />
        <path d="M12 66 L1 80 L19 79 Z" fill={accent2} />
        <path d="M46 66 q10 12 20 4" fill={accent2} opacity=".8" />
        <circle cx="74" cy="50" r="3.2" fill="#0B132B" />
        <path d="M64 58 q11 3 18 -2" stroke={soft} strokeWidth="3" fill="none" strokeLinecap="round" />
      </>
    ),
    angelfish: (
      <>
        <path d="M50 12 L44 -1 L58 -1 Z" fill={accent2} />
        <ellipse cx="50" cy="50" rx="21" ry="33" fill={g} />
        <path d="M50 84 L39 98 L61 98 Z" fill={accent2} />
        <path d="M31 40 q19 10 38 0" stroke={soft} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M33 58 q17 9 34 0" stroke={soft} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M27 50 q-10 -4 -16 -12 q2 14 16 16" fill={accent2} opacity=".85" />
        <circle cx="41" cy="32" r="3.2" fill="#0B132B" />
      </>
    ),
    crab: (
      <>
        <path d="M26 64 q-13 2 -17 13" stroke={accent2} strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M32 72 q-10 6 -12 15" stroke={accent2} strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M74 64 q13 2 17 13" stroke={accent2} strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M68 72 q10 6 12 15" stroke={accent2} strokeWidth="4" fill="none" strokeLinecap="round" />
        <ellipse cx="50" cy="58" rx="28" ry="20" fill={g} />
        <ellipse cx="16" cy="38" rx="11" ry="8" transform="rotate(-22 16 38)" fill={accent2} />
        <ellipse cx="84" cy="38" rx="11" ry="8" transform="rotate(22 84 38)" fill={accent2} />
        <path d="M40 42 L38 29" stroke={g} strokeWidth="3.4" strokeLinecap="round" />
        <path d="M60 42 L62 29" stroke={g} strokeWidth="3.4" strokeLinecap="round" />
        <circle cx="37.5" cy="26" r="4" fill="#fff" />
        <circle cx="62.5" cy="26" r="4" fill="#fff" />
        <circle cx="37.5" cy="26" r="1.8" fill="#0B132B" />
        <circle cx="62.5" cy="26" r="1.8" fill="#0B132B" />
        <path d="M42 60 q8 6 16 0" stroke={soft} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      </>
    ),
    octopus: (
      <>
        <path d="M22 56 A28 32 0 0 1 78 56 L78 60 A28 8 0 0 1 22 60 Z" fill={g} />
        <path d="M30 66 q-9 12 0 20 q7 7 -2 13" stroke={g} strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M42 68 q-5 14 2 22 q4 7 -3 11" stroke={g} strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M58 68 q5 14 -2 22 q-4 7 3 11" stroke={g} strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M70 66 q9 12 0 20 q-7 7 2 13" stroke={g} strokeWidth="5" fill="none" strokeLinecap="round" />
        <ellipse cx="41" cy="42" rx="5.5" ry="7" fill="#fff" />
        <ellipse cx="59" cy="42" rx="5.5" ry="7" fill="#fff" />
        <ellipse cx="41.5" cy="43" rx="2.6" ry="3.6" fill="#0B132B" />
        <ellipse cx="58.5" cy="43" rx="2.6" ry="3.6" fill="#0B132B" />
      </>
    ),
    manta: (
      <>
        <path
          d="M50 14 C63 26 71 46 92 58 C72 63 57 63 50 76 C43 63 28 63 8 58 C29 46 37 26 50 14 Z"
          fill={g}
        />
        <path d="M50 20 L50 72" stroke={soft} strokeWidth="2.4" />
        <path d="M50 74 L42 92" stroke={g} strokeWidth="4" strokeLinecap="round" />
        <circle cx="40" cy="30" r="2.6" fill="#0B132B" />
        <circle cx="60" cy="30" r="2.6" fill="#0B132B" />
        <path d="M34 44 q10 8 16 10" stroke={soft} strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M66 44 q-10 8 -16 10" stroke={soft} strokeWidth="2" fill="none" strokeLinecap="round" />
      </>
    ),
    whale: (
      <>
        <path d="M16 50 L1 30 L1 74 Z" fill={accent2} />
        <ellipse cx="50" cy="52" rx="34" ry="22" fill={g} />
        <ellipse cx="52" cy="64" rx="26" ry="9" fill="rgba(255,255,255,.18)" />
        <path d="M42 72 q9 12 18 3" fill={accent2} />
        <circle cx="70" cy="46" r="3.2" fill="#0B132B" />
        <path d="M60 58 q12 4 22 0" stroke={soft} strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M54 34 q-3 -8 -10 -9" stroke={accent2} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <circle cx="42" cy="22" r="3.4" fill="rgba(255,255,255,.5)" />
        <circle cx="32" cy="14" r="2.4" fill="rgba(255,255,255,.35)" />
      </>
    ),
    seahorse: (
      <>
        <path
          d="M60 12 q-17 3 -21 19 q-3 13 4 24 q6 10 2 18 q-3 7 -11 8 q-9 1 -13 -7 q-3 -8 5 -11"
          fill="none"
          stroke={g}
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path d="M46 26 q-11 7 -13 19" stroke={soft} strokeWidth="3" fill="none" strokeLinecap="round" opacity=".7" />
        <path d="M52 20 q11 4 8 15 q-3 9 -13 8" fill={accent2} opacity=".5" />
        <path d="M62 9 q11 -2 15 6 q-9 3 -15 1 z" fill={accent2} />
        <circle cx="52" cy="21" r="2.7" fill="#0B132B" />
        <path d="M76 46 q10 -7 13 2 q-8 4 -13 1 z" fill={accent2} opacity=".85" />
        <circle cx="40" cy="40" r="1.8" fill={soft} />
        <circle cx="46" cy="52" r="1.8" fill={soft} />
      </>
    ),
    nautilus: (
      <>
        <circle cx="50" cy="52" r="33" fill={g} />
        <path
          d="M50 52 a23 23 0 0 1 23 -23 a17 17 0 0 1 -17 28 a12 12 0 0 1 -6 -23 a7 7 0 0 1 8 7"
          fill="none"
          stroke={soft}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path d="M24 78 q-6 8 -10 18 q10 -7 18 -8" fill={accent2} opacity=".9" />
        <path d="M40 80 q-4 9 -3 18" stroke={accent2} strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M56 80 q4 9 2 17" stroke={accent2} strokeWidth="4" fill="none" strokeLinecap="round" />
        <ellipse cx="48" cy="60" rx="12" ry="10" fill="rgba(255,255,255,.16)" />
        <circle cx="42" cy="46" r="2.2" fill="#0B132B" />
      </>
    ),
    lanternfish: (
      <>
        <path d="M74 50 L97 33 L97 67 Z" fill={accent2} />
        <ellipse cx="46" cy="50" rx="30" ry="17" fill={g} />
        <path d="M42 34 q-2 -12 8 -16 q4 10 0 16" fill={accent2} opacity=".8" />
        <path d="M42 66 q4 10 12 6" fill={accent2} opacity=".6" />
        <circle cx="25" cy="45" r="4.4" fill="#fff" />
        <circle cx="25" cy="45" r="1.9" fill="#0B132B" />
        <circle cx="32" cy="61" r="3.6" fill="#FFE9A8" opacity=".28" />
        <circle cx="32" cy="61" r="2.4" fill="#FFE9A8" />
        <circle cx="46" cy="60" r="2.4" fill="#FFE9A8" />
        <circle cx="58" cy="61" r="2.2" fill="#FFE9A8" />
        <circle cx="52" cy="40" r="2" fill="#FFE9A8" />
      </>
    ),
    anglerfish: (
      <>
        <path d="M78 52 L98 33 L98 71 Z" fill={accent2} />
        <path
          d="M20 50 q4 -22 26 -24 q26 -2 34 22 q4 12 -8 20 q-20 12 -38 4 q-12 -6 -14 -22 z"
          fill={g}
        />
        <path d="M26 44 q22 -6 44 2" stroke={soft} strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M44 39 q-5 -22 7 -26 q2 10 6 14" stroke={accent2} strokeWidth="3.4" fill="none" strokeLinecap="round" />
        <circle cx="54" cy="12" r="11" fill="#FFE9A8" opacity=".2" />
        <circle cx="54" cy="12" r="6.5" fill="#FFE9A8" />
        <circle cx="34" cy="40" r="3.6" fill="#fff" />
        <circle cx="34" cy="40" r="1.7" fill="#0B132B" />
        <path d="M26 58 q22 12 46 0" stroke={soft} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M34 60 l3 7 M46 63 l2 7 M58 62 l-2 7" stroke={soft} strokeWidth="2.2" strokeLinecap="round" />
      </>
    ),
  }

  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-hidden="true"
      className={className}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={accent} />
          <stop offset="100%" stopColor={accent2} />
        </linearGradient>
      </defs>
      {shapes[kind] || shapes.starfish}
    </svg>
  )
}
