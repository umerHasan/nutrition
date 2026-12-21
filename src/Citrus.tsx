// Original layered citrus illustration. Seeded marks keep the rind stable across renders.
export function Citrus() {
  return (
    <svg className="art" aria-hidden="true" viewBox="0 0 520 300">
      <defs>
        <radialGradient id="rind" cx=".32" cy=".27" r=".78">
          <stop stopColor="#ffcd43" />
          <stop offset=".62" stopColor="#ff9915" />
          <stop offset="1" stopColor="#ef6011" />
        </radialGradient>
        <linearGradient id="flesh" x2=".6" y2="1">
          <stop stopColor="#ffbd26" />
          <stop offset="1" stopColor="#ff7910" />
        </linearGradient>
        <g id="leaf">
          <path fill="#26654a" d="M0 0Q40 -75 144 -38Q80 38 0 0" />
          <path fill="#518453" d="M0 0Q40 -75 144 -38Q80 -32 0 0" />
          <path
            fill="none"
            stroke="#b9cc72"
            strokeWidth="2"
            d="M-12 6Q60 -28 131 -35"
          />
        </g>
        <g id="piece">
          <path
            fill="url(#flesh)"
            d="M3 -9Q-4 -14 1 -30L6 -85Q7 -96 19 -93Q34 -90 48 -81Q55 -77 48 -68L13 -15Q10 -8 3 -9"
          />
          {Array.from({ length: 25 }, (_, i) => (
            <ellipse
              key={i}
              rx={1 + (i % 2)}
              ry={3 + (i % 5)}
              fill={i % 3 ? "#ffe598" : "#fc6011"}
              opacity=".44"
              transform={
                "rotate(" +
                (6 + ((i * 17) % 24)) +
                ") translate(0 " +
                (-25 - ((i * 37) % 59)) +
                ")"
              }
            />
          ))}
        </g>
      </defs>
      <ellipse
        cx="273"
        cy="264"
        rx="197"
        ry="15"
        fill="#d59a40"
        opacity=".22"
      />
      <use
        href="#leaf"
        transform="translate(372 201) rotate(-27) scale(1.16)"
      />
      <use href="#leaf" transform="translate(385 211) rotate(25) scale(.92)" />
      <circle cx="324" cy="158" r="109" fill="url(#rind)" />
      {Array.from({ length: 370 }, (_, i) => (
        <circle
          key={i}
          transform={"translate(324 158) rotate(" + i * 137.5 + ")"}
          cy={Math.sqrt(i) * 5.48}
          r={0.55 + (i % 4) * 0.3}
          fill={i % 3 ? "#c6560b" : "#ffef94"}
          opacity=".26"
        />
      ))}
      <path
        d="M297 74Q305 47 332 23"
        fill="none"
        stroke="#574930"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <use href="#leaf" transform="translate(305 51) rotate(16)" />
      <use
        href="#leaf"
        transform="translate(301 54) scale(-1.08 1) rotate(-8)"
      />
      <use
        href="#leaf"
        transform="translate(137 222) scale(-.87 .87) rotate(45)"
      />
      <g transform="translate(188 174) rotate(-18) scale(1 .94)">
        <circle cx="12" cy="4" r="110" fill="#ee680b" />
        <circle r="110" fill="#ffac1d" />
        <circle r="103" fill="#ffefc2" />
        {Array.from({ length: 10 }, (_, i) => (
          <use key={i} href="#piece" transform={"rotate(" + 36 * i + ")"} />
        ))}
      </g>
      <use href="#leaf" transform="translate(271 268) rotate(-6) scale(.8)" />
      {[
        [90, 76],
        [462, 104],
        [53, 203],
      ].map(([x, y]) => (
        <path
          key={x}
          transform={"translate(" + x + " " + y + ")"}
          d="M0 -13Q2 -2 10 0Q2 2 0 13Q-2 2 -10 0Q-2 -2 0 -13"
          fill="#cc7222"
        />
      ))}
    </svg>
  );
}
