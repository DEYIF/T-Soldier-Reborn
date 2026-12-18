import { code } from '../game/knocks'

const ink = '#202331',
  ivory = '#fff2c5',
  yellow = '#ffc442',
  red = '#e84c32',
  aqua = '#69d8c6',
  teal = '#136768',
  shadow = '#353046'
const repeat = (n: number) => Array.from({ length: n }, (_, i) => i)
function Shine({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <path
      transform={'translate(' + x + ' ' + y + ') scale(' + size + ')'}
      fill={ivory}
      strokeWidth="2.5"
      d="M0 -25 Q2 -3 17 0 Q2 3 0 25 Q-2 3 -17 0 Q-2 -3 0 -25Z"
    />
  )
}
function Caption({ x, y, w, txt }: { x: number; y: number; w: number; txt: string }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') rotate(-4)'}>
      <path
        d={
          'M-10 9 Q0 -54 ' +
          w / 2 +
          ' -54 Q' +
          (w + 15) +
          ' -52 ' +
          w +
          ' 3 Q' +
          (w - 10) +
          ' 40 ' +
          w * 0.68 +
          ' 40 L' +
          w * 0.74 +
          ' 66 L' +
          w * 0.48 +
          ' 41 Q-9 46 -10 9Z'
        }
        fill={ivory}
      />
      <text
        x={w / 2 - 4}
        y="9"
        fill={ink}
        strokeWidth=".9"
        fontSize="31"
        textAnchor="middle"
        fontWeight="900"
      >
        {txt}
      </text>
    </g>
  )
}
function Bucket({ surprise = false }: { surprise?: boolean }) {
  return (
    <g strokeWidth="6">
      <path fill={red} d="M-42 68 Q-133 122 -169 68 L-140 119 L-174 135 Q-82 152 -42 90Z" />
      <path fill={teal} d="M-88 192 Q-76 43 0 48 Q72 49 87 192Z" />
      <path
        d="M-33 120 V185 H36 V120 M-59 79 L-44 107 H-20 V84 M56 79 L43 107 H20 V84"
        fill="none"
        stroke={aqua}
        strokeWidth="6"
      />
      <path
        fill={yellow}
        strokeWidth="3"
        d="M0 128L7 140L21 141L11 151L14 165L0 158L-14 165L-11 151L-21 141L-7 140Z"
      />
      <path fill={red} d="M-81 46 Q-112 85 -12 100 Q23 92 76 76 Q90 63 68 44Z" />
      <path fill={shadow} d="M-109 -37 Q-106 71 7 72 Q102 68 106 -40Z" />
      <path fill={ink} stroke="none" d="M-88 -22Q-60 47 9 55Q98 55 101 -31Z" />
      {[-1, 1].map((s) => (
        <g key={s}>
          <ellipse cx={s * 41} cy="11" rx="15.5" ry={surprise ? 27 : 23} fill={ivory} stroke="none" />
          <ellipse
            cx={s * 41 + 3}
            cy="12"
            rx={surprise ? 6 : 10}
            ry={surprise ? 13 : 16}
            fill={ink}
            stroke="none"
          />
          <circle cx={s * 41 + 5} cy="4" r="4" fill="white" stroke="none" />
          <ellipse cx={s * 68} cy="35" rx="11" ry="6" fill="#ff785b" stroke="none" />
        </g>
      ))}
      {surprise ? (
        <ellipse cx="6" cy="40" rx="7" ry="8" fill={ivory} />
      ) : (
        <path d="M-5 37Q5 49 16 35" stroke={ivory} fill="none" strokeWidth="4" />
      )}
      <path fill="#de781c" d="M-111 -27 Q-106 -142 -2 -146 Q102 -143 110 -34Z" />
      <path fill={yellow} stroke="none" d="M-102 -43 Q-91 -144 2 -142 Q74 -141 82 -49Z" />
      <path d="M-64 -100 Q-53 -114 -32 -119" fill="none" stroke={ivory} strokeWidth="10" />
      <path fill={ink} d="M-107 -78L109 -83L109 -57L-109 -54Z" />
      <rect x="-125" y="-52" width="249" height="27" rx="13" fill={yellow} />
      <circle cx="23" cy="-75" r="36" fill="#ae5528" />
      <circle cx="23" cy="-75" r="26" fill={ivory} />
      <path fill="#fff" stroke="none" d="M17 -87 L29 -86L15 -70 L8 -73Z" />
    </g>
  )
}
function Mop() {
  return (
    <g transform="rotate(19)" strokeWidth="6">
      <rect x="-9" y="-10" width="19" height="335" rx="8" fill="#d87b41" />
      {[-2, -1, 0, 1, 2].map((i) => (
        <path
          key={i}
          fill={ivory}
          d={
            'M0 -28 Q' +
            i * 22 +
            ' -47 ' +
            (i * 31 - 10) +
            ' 23 Q' +
            (i * 33 + 2) +
            ' 55 ' +
            (i * 32 + 15) +
            ' 26 Q' +
            i * 17 +
            ' -9 0 12Z'
          }
        />
      ))}
      <rect x="-29" y="-48" width="58" height="25" rx="8" fill={teal} />
      <rect x="-12" y="-61" width="24" height="15" fill={yellow} />
    </g>
  )
}
function Tower({ x, y, k }: { x: number; y: number; k: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + k + ')'} strokeWidth="5">
      <path d="M-36 0H36V300H-36Z" fill="#78445a" />
      <path fill={shadow} d="M-38 0H-2V300H-38Z" />
      <path d="M-48 10L-2 -85L48 10Z" fill={red} />
      <path d="M-48 10L-2 -85L-9 10Z" fill="#843348" />
      <path d="M0 -80V-121L51 -105L0 -98" fill={yellow} />
      <path d="M-44 13H44V33H-44Z" fill="#cb6956" />
      {[60, 110].map((v) => (
        <g key={v}>
          {[-15, 15].map((i) => (
            <rect key={i} x={i - 5} y={v} width="11" height="25" rx="5" fill={yellow} strokeWidth="3" />
          ))}
        </g>
      ))}
    </g>
  )
}
function Twilight() {
  return (
    <>
      <rect width="960" height="410" fill="url(#sunset)" stroke="none" />
      <circle cx="345" cy="182" r="163" fill={ivory} stroke="none" />
      <g stroke="none" fill="#ffdead">
        <path d="M0 144 Q35 107 84 123 Q138 58 188 102 L260 127Z M464 177 Q536 169 554 135 Q570 117 605 133 Q650 108 691 160L831 182Z M501 66L591 32L682 65Z" />
      </g>
      <path fill="#87455b" stroke="none" d="M0 237l175 -102 122 137L525 180l90 52 101 -78 255 82V410H0Z" />
      <path fill={shadow} d="M-20 179L150 206L347 210L502 257L674 376V441H-44Z" />
      <Tower x={232} y={145} k={1.14} />
      <Tower x={125} y={183} k={0.95} />
      <Tower x={342} y={201} k={0.81} />
      <path
        fill="#a75750"
        d="M44 312V203H79V222H112V202H146V222H186V204H216V222H259V204H290V222H328V204H363V222H402V202H434V350L49 380Z"
      />
      <path fill="url(#inkdots)" stroke="none" d="M49 294L434 237V366H49Z" />
      <path fill="#5d3d54" d="M200 314V249L180 222L205 228Q257 189 312 227L336 219L321 250V323Z" />
      <path fill={ink} d="M219 327V271Q255 212 302 268V333Z" />
      <path d="M202 354L778 441L985 361L290 301Z" fill={yellow} />
      <path fill="#b75a49" d="M218 325L966 389V454H204Z" />
      <path fill={ink} d="M-5 318L124 289L247 312L274 358L509 410H0Z" />
      {repeat(7).map((i) => (
        <path key={i} d={'M' + (375 + i * 54) + ' ' + (303 + i * 6) + 'v39'} strokeWidth="10" />
      ))}
      <path fill={ink} d="M960 318Q758 309 547 383L476 421H988Z" />
      <path
        d="M463 150q20 -12 32 5q0 -16 20 -19 M535 129q8 -10 21 0q2 -12 13 -15"
        fill="none"
        strokeWidth="4"
      />
      <g transform="translate(750 212) rotate(8)" strokeWidth="7">
        <path fill={red} d="M-20 -4Q-97 -32 -158 34L-197 83L-157 78L-186 114Q-61 88 -13 49Z" />
        <path fill="#9e3541" d="M-184 111Q-141 76 -64 49L-26 51Z" />
        <path
          fill="#725062"
          d="M-34 54L-59 87L-83 68L-107 103L-55 133L3 87L57 112L89 72L94 133L34 140L-23 117Z"
        />
        <path fill="#79c9cf" d="M-33 -24L27 -23L51 61L-44 75L-62 26Z" />
        <path fill={red} d="M-44 -78Q-85 -82 -99 -141Q-28 -116 -19 -81Z" />
        <path fill="#b9eff0" d="M-60 -58Q-41 -120 20 -88Q61 -69 62 -15L-25 9L-68 -18Z" />
        <path fill="#518baf" d="M-61 -48L3 -85L-12 -6L-58 -15Z" />
        <path fill="#437284" d="M-19 -42L79 -66L60 -10L-26 9Z" />
        <path d="M12 -40l-6 24M32 -43l-6 22M50 -47l-6 21" strokeWidth="6" />
        <path fill={yellow} d="M-44 49Q-9 23 34 41L44 63L-41 75Z" />
        <path fill={ivory} d="M73 48L117 -72L145 -95L147 -56L91 58Z" />
        <path fill={yellow} d="M59 18L117 47L102 58L49 30Z" />
        <circle cx="71" cy="50" r="21" fill="#97d0d9" />
      </g>
      <Caption x={417} y={78} w={182} txt="通关啦！" />
      <Shine x={884} y={105} />
      <Shine x={913} y={156} size={0.7} />
      {[0, 1, 2].map((i) => (
        <g
          key={i}
          transform={'translate(' + (583 - i * 48) + ' ' + (297 + i * 25) + ') rotate(' + i * 32 + ')'}
        >
          <ellipse rx="15" ry="19" fill={yellow} />
          <path d="M0 -8V8" strokeWidth="4" />
        </g>
      ))}
    </>
  )
}
function ClockIn() {
  return (
    <>
      <rect width="960" height="410" fill="#367f81" />
      {repeat(7).map((i) => (
        <g key={i} transform={'translate(' + (i * 155 - 60) + ' -5)'}>
          <rect width="150" height="420" fill={i % 2 ? '#477f80' : '#386671'} strokeWidth="2" />
          {[40, 54, 68].map((y) => (
            <path key={y} d={'M37 ' + y + 'h75'} />
          ))}
          <rect width="16" height="54" x="116" y="211" fill="#cc8957" />
        </g>
      ))}
      <path fill="url(#inkdots)" d="M0 0 L808 410 H0Z" stroke="none" />
      <path fill="#fdd68d" stroke="none" opacity=".4" d="M272 0H529L749 410H208Z" />
      <g transform="translate(56 132) rotate(-5)">
        <rect width="206" height="267" rx="20" fill="#b84d33" />
        <rect width="185" height="247" rx="15" fill="#dd8156" />
        <rect x="18" y="27" width="151" height="166" rx="11" fill={ivory} />
        <path d="M18 73H168" />
        <text x="94" y="62" fontWeight="900" fontSize="26" stroke="none" textAnchor="middle" fill={ink}>
          环境卫生部
        </text>
        <text x="94" y="133" fontWeight="900" fontSize="50" stroke="none" textAnchor="middle" fill={ink}>
          夜 班
        </text>
        <path d="M50 159H139M75 173H115" strokeWidth="5" />
      </g>
      <g transform="translate(400 229) rotate(8) scale(1.18)">
        <Bucket />
      </g>
      <g transform="translate(281 94)">
        <Mop />
      </g>
      <path
        fill={yellow}
        d="M207 304Q167 283 174 249Q187 223 205 244Q222 228 237 246L245 276Q246 297 207 304Z"
      />
      <path fill={teal} d="M461 337Q530 303 586 237L631 261Q584 351 503 380Z" />
      <g transform="translate(747 12) rotate(5)">
        <rect x="-70" y="22" width="253" height="404" rx="40" fill="#ad6141" strokeWidth="8" />
        <rect x="-90" width="252" height="420" rx="40" fill="#d8924a" strokeWidth="8" />
        <circle cx="36" cy="119" r="94" fill={yellow} />
        <circle cx="36" cy="119" r="77" fill={ivory} />
        {repeat(12).map((i) => (
          <path key={i} d="M36 55V62" transform={'rotate(' + i * 30 + ' 36 119)'} />
        ))}
        <path d="M36 75V153" strokeWidth="10" />
        <circle cx="36" cy="119" r="6" fill={red} />
        <rect x="-51" y="252" width="177" height="27" rx="10" fill={ink} />
        <g transform="translate(-124 181) rotate(7)">
          <path fill={ivory} d="M0 0H173V80H0Z" />
          <path d="M68 24H149M68 42H121" strokeWidth="4" />
          <circle cx="35" cy="37" r="20" fill={aqua} />
          <path d="M86 61H137" stroke={red} strokeWidth="8" />
        </g>
        <path
          fill={yellow}
          d="M-155 261Q-163 237 -135 220L-111 210Q-88 204 -99 229L-73 224Q-36 244 -81 276Q-130 310 -155 261Z"
        />
      </g>
      <g transform="translate(621 158) rotate(-14)">
        <text fill={yellow} fontWeight="1000" fontSize="50" paintOrder="stroke" strokeWidth="9">
          咔哒
        </text>
      </g>
      <Shine x={579} y={60} />
    </>
  )
}

function Revival() {
  return (
    <>
      <rect width="960" height="410" fill={aqua} />
      {repeat(24).map((i) => (
        <path
          key={i}
          d="M471 210L391 -400H485Z"
          transform={'rotate(' + i * 15 + ' 471 210)'}
          fill={ivory}
          opacity=".45"
          stroke="none"
        />
      ))}
      <path d="M-10 354H217Q300 355 303 270V223H406" strokeWidth="79" fill="none" />
      <path d="M-10 354H217Q300 355 303 270V223H406" strokeWidth="62" fill="none" stroke={red} />
      <path d="M-10 337H217Q286 336 286 269V223" strokeWidth="10" fill="none" stroke="#ff9853" />
      <path d="M450 312H673Q767 312 763 191V100" strokeWidth="102" fill="none" />
      <path d="M450 312H673Q767 312 763 191V100" strokeWidth="84" stroke={teal} fill="none" />
      <g transform="translate(452 212)">
        <rect x="-137" y="-146" width="274" height="313" rx="70" fill={teal} strokeWidth="9" />
        <rect x="-112" y="-102" width="225" height="224" rx="48" fill={ink} />
        <rect x="-94" y="-87" width="188" height="193" rx="42" fill="#40adb1" />
        <path fill="url(#inkdots)" d="M-90 65L61 -81L94 -42V86H-90Z" stroke="none" />
        <path d="M-89 -46L-43 -79M-86 -18L-9 -78" stroke={ivory} strokeWidth="9" />
        <path fill={ivory} d="M-64 76Q-84 -11 -46 7Q0 -40 35 -7Q78 -4 70 76Z" />
        <circle cx="-15" cy="34" r="6" fill={ink} />
        <circle cx="16" cy="34" r="6" fill={ink} />
        <rect x="-155" y="68" width="310" height="64" rx="30" fill={yellow} />
        <path d="M-84 98H84" strokeDasharray="14 16" strokeWidth="18" />
        <circle cy="-140" r="48" fill={yellow} />
        <path d="M-25 -140H25M0 -165V-115" stroke={red} strokeWidth="15" />
      </g>
      <g transform="translate(158 300)">
        <path d="M-114 -52H114L49 31V60H-49V31Z" fill="#be6946" />
        <ellipse cy="-52" rx="115" ry="34" fill={yellow} />
        <ellipse cy="-52" rx="95" ry="18" fill={ink} />
        <path
          fill="#ab6ac5"
          d="M-82 -54Q-83 -79 -57 -75Q-51 -129 -9 -97Q6 -139 24 -124Q34 -112 32 -97Q91 -112 83 -50Q-22 -31 -82 -54Z"
        />
        <g transform="translate(-8 -144) rotate(28)">
          <rect x="-43" y="-30" width="86" height="60" rx="13" fill={yellow} />
          <circle cx="-22" cy="0" r="8" fill={red} />
          <path d="M0 -9H25M0 8H15" />
        </g>
        <path d="M-39 -227l5 33M6 -242v36M50 -220l-7 29" fill="none" />
      </g>
      <g transform="translate(763 190) rotate(12)">
        <path
          d="M-54 61Q-108 -15 -139 53Q-163 90 -104 89L-126 116Q-200 83 -170 23Q-113 -43 -36 31Z"
          fill={red}
        />
        <path d="M-41 70L-64 136Q-41 153 -18 142L0 90L29 131Q59 141 74 115L44 68Z" fill="#815444" />
        <path d="M-54 38L-119 -28L-103 -52L-35 -25H35L101 -76L129 -56L49 43L67 85H-57Z" fill={teal} />
        <path
          d="M-109 -31Q-163 -61 -128 -88Q-108 -99 -91 -64L-91 -43Z M108 -77Q112 -115 141 -106Q164 -70 122 -56Z"
          fill={yellow}
        />
        <ellipse cy="-22" rx="78" ry="65" fill={shadow} />
        <path d="M-61 -30L-21 -18L-55 -9M49 -36L19 -19L53 -14" stroke={ivory} strokeWidth="7" fill="none" />
        <ellipse cy="4" rx="11" ry="14" fill={red} />
        <path d="M-91 -48Q-74 -120 0 -120Q57 -123 93 -53Z" fill="#438399" />
        <path d="M-85 -72Q-118 -89 -91 -129L-51 -90 M61 -96L87 -137Q118 -105 83 -72Z" fill={ivory} />
        <path d="M-90 -54H90" stroke={yellow} strokeWidth="12" />
      </g>
      <Caption x={625} y={350} w={269} txt="尾巴又接反了！" />
      <text
        x="523"
        y="106"
        transform="rotate(-13 523 106)"
        fontSize="84"
        fontWeight="900"
        strokeWidth="12"
        fill={yellow}
        paintOrder="stroke"
      >
        叮！
      </text>
      <Shine x={251} y={86} />
      <Shine x={904} y={167} />
      <Shine x={324} y={348} />
    </>
  )
}
function Silence() {
  return (
    <>
      <rect width="960" height="410" fill="#2f3654" />
      <path d="M0 400L963 12V400Z" stroke="none" fill="url(#inkdots)" />
      {[0, 1].map((i) => (
        <g key={i} transform={'translate(' + (575 + i * 124) + ' ' + (180 - i * 53) + ')'}>
          <path d="M0 270V70Q0 0 71 0H260" fill="none" strokeWidth={i ? 54 : 86} />
          <path
            d="M0 270V70Q0 0 71 0H260"
            fill="none"
            stroke={i ? teal : '#9a5446'}
            strokeWidth={i ? 42 : 75}
          />
          <rect x={i ? -31 : -53} y="86" width={i ? 62 : 106} height="23" rx="8" fill={i ? aqua : yellow} />
        </g>
      ))}
      <g transform="translate(63 46) rotate(-7)">
        <rect x="0" y="0" width="430" height="495" fill="#9e5949" rx="21" strokeWidth="8" />
        <rect x="21" y="20" width="385" height="453" fill={ivory} />
        <rect x="118" y="-6" width="175" height="38" rx="9" fill="#5b9ba6" />
        <text x="216" y="85" fill={ink} textAnchor="middle" fontWeight="900" fontSize="30" stroke="none">
          维修班 · 点名册
        </text>
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} transform={'translate(45 ' + (113 + i * 58) + ')'}>
            <rect width="340" height="58" fill="none" strokeWidth="2" />
            <rect x="19" y="18" width="22" height="22" strokeWidth="3" fill="none" />
            <text x="92" y="41" fill={shadow} fontSize="29" fontWeight="800" stroke="none">
              {['藻叔', '毛巾卷', '花洒姐', '锤三', '阿霜'][i]}
            </text>
            <g style={{ animation: 'wear-off .72s ' + i * 0.26 + 's both ease-in-out' }}>
              <path d="M91 16l118 9 -98 7 72 6 -75 8" fill="none" stroke={ivory} strokeWidth="10" />
              {repeat(8).map((j) => (
                <circle
                  key={j}
                  cx={201 + j * 13}
                  cy={29 + Math.sin(j * 5 + i) * 18}
                  r={6 - j * 0.62}
                  fill="#833c87"
                  stroke="none"
                />
              ))}
            </g>
          </g>
        ))}
      </g>
      <g transform="translate(795 329) rotate(-19) scale(1.27)">
        <Bucket surprise />
      </g>
      <path d="M639 229l-45 -22M657 211l-24 -48M680 193v-32" stroke={ivory} strokeWidth="9" />
      {[...code].map((note, i) => (
        <text
          key={i}
          x={535 + i * 107}
          y={85 + 19 * Math.sin(i * 4)}
          style={{ animation: 'tap-note .45s ' + (0.37 + i * 0.44) + 's both' }}
          fontSize={note === '叮' ? 58 : 79}
          fontWeight="1000"
          textAnchor="middle"
          strokeWidth="13"
          fill={note === '叮' ? aqua : yellow}
          paintOrder="stroke"
        >
          {note}
        </text>
      ))}
    </>
  )
}
export function Illustration({ page }: { page: number }) {
  const Art = [Twilight, ClockIn, Revival, Silence][page]
  return (
    <svg
      viewBox="0 0 960 410"
      role="img"
      aria-label={
        [
          '勇者抱着战利品离开夕阳下的魔王城',
          '桶仔戴上头灯，在环境卫生部打卡',
          '拖把扫起工牌，复生舱吐出门卫',
          '点名册上的名字正被擦掉，铜管响起' + code,
        ][page]
      }
      stroke={ink}
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="5"
    >
      <defs>
        <linearGradient id="sunset" x2="0" y2="1">
          <stop stopColor="#cb5163" />
          <stop offset=".56" stopColor="#ffa95c" />
          <stop offset="1" stopColor="#ffd984" />
        </linearGradient>
        <pattern
          id="inkdots"
          width="9"
          height="9"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(20)"
        >
          <circle cx="4" cy="4" r="2.8" stroke="none" fill={ink} opacity=".5" />
        </pattern>
      </defs>
      <Art />
    </svg>
  )
}
