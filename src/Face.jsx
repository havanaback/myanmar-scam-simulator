import React from 'react'
export default function Face({id,speaking,anger,feeling,audio}){
 const lady=id===0||id===2,skin=['#ffe799','#e6ab74','#ffcea4','#ffdaa2'][id],hair=['#804814','#342823','#be642b','#5b4031'][id]
 const smile=['warm','joy','ease','shy'].includes(feeling)
 const worried=['guard','care','tired'].includes(feeling)
 const raised=['surprise','curious'].includes(feeling)
 return <svg className={'face '+(speaking?'speaking ':'')+(audio?'byvoice ':'')+(feeling||'')} viewBox="0 0 200 165">
 <g stroke="#100c0a" strokeWidth={6} strokeLinejoin="round" strokeLinecap="round">
 {lady&&<path d="M14 150Q23 137 20 117Q11 89 24 72C32 56 18 37 40 21Q55 10 74 17Q90 23 110 10C142 -2 154 31 173 44Q194 58 178 87Q170 97 181 129Q184 140 193 147Q161 158 145 150Q130 145 110 151Q91 157 71 151Q46 163 14 150Z" fill={hair}/>}
 <path fill={skin} d="M58 92Q41 80 40 100Q41 117 57 116Q64 145 105 143Q142 144 144 115Q165 103 149 91L146 74Q136 38 96 39Q54 42 58 92Z"/>
 {lady?<><path d="M47 94C47 61 59 34 79 38Q94 39 101 47Q118 30 133 42Q143 51 143 63Q158 69 151 84L144 93Q144 72 135 72Q130 55 118 54Q108 54 101 64Q82 44 69 72L60 96Z" fill="#442814"/>
 <path fill={skin} stroke="none" d="M60 101L73 73Q85 55 101 69Q119 47 131 76L141 85V112H60Z"/>
 <path d="M53 91Q33 98 49 114L58 110Z" fill="#f8d600" strokeWidth={4}/><ellipse cx="148" cy="99" rx="11" ry="12" fill="#ffdc0d" strokeWidth={4}/><circle cx="148" cy="99" r="4" fill="#472a16" strokeWidth={3}/></>:<path fill={hair} d="M55 99Q28 71 42 47L36 33L69 35Q89 7 133 30Q165 34 154 96L144 89L132 61Q112 74 89 66L97 52L73 64L63 90Z"/>}
 <g strokeWidth={4}><path d={worried?"M76 80Q87 80 94 72M113 72Q120 79 130 78M94 93Q79 104 96 105":raised?"M76 71Q86 61 95 69M113 77Q121 67 130 75M94 93Q79 104 96 105":"M77 78q9-10 17-1M113 76q7-9 14 0M94 93Q79 104 96 105"} fill="none"/>
 {smile&&<g fill="#f44b34" opacity={feeling==="shy"?.52:.27} stroke="none"><ellipse cx="72" cy="103" rx="11" ry="6"/><ellipse cx="129" cy="103" rx="11" ry="6"/></g>}
 {anger>=25&&!smile&&<g opacity={anger>=60?1:.62}><path d="M73 72L95 80M112 80L132 71" stroke="#421e0c" strokeWidth="6"/><ellipse cx="72" cy="104" rx="10" ry="6" stroke="none" fill="#ff3a22" opacity=".55"/><ellipse cx="127" cy="104" rx="10" ry="6" stroke="none" fill="#ff3a22" opacity=".55"/></g>}<g className="eyes"><circle cx="86" cy="87" r="2"/><circle cx="121" cy="86" r="2"/></g>
 {id===3&&<path d="M65 81H96L94 96Q75 109 65 93ZM106 81H138L131 98Q114 105 108 93ZM96 84H106" fill="#c3ebff75"/>}
 <g className="mouth"><path d={smile?"M78 115Q102 127 128 114Q105 141 78 115Z":worried?"M83 123Q102 111 122 121Q102 117 83 123Z":raised?"M92 117Q103 111 113 117Q113 128 103 128Q92 128 92 117Z":anger>=60?"M78 123Q100 101 129 120Q103 138 78 123Z":"M77 118Q102 116 131 117L129 122Q104 123 78 122Z"} fill="#cf604a"/></g>
 {id===1&&<path fill={hair} d="M65 116Q90 98 102 108Q118 101 139 114L128 118L104 114L79 119Z"/>}
 </g></g></svg>
}
