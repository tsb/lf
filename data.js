const mirrors = [
    { 
        id: 1, 
        name: '無し',
        reductions: []
    },
    {
        id: 2,
        name: '天命',
        reductions: [
            { skill: 'B', reduction: 25 },
            { skill: 'C', reduction: 15 }
        ]
    },
    {
        id: 14,
        name: '廻り(30%)',
        reductions: [
            { skill: 'B', reduction: 30 }
        ],
        special: {
            type: 'adjacent_ct_reduction',
            triggerSkill: 'C',
            targetCT: ['A', 'B', 'C'],
            reduction: 12,
            isPercent: true
        }
    },
    {
        id: 15,
        name: '感情(弐段２秒)',
        reductions: [],
        special: {
            type: 'self_ct_reduction_fixed',
            triggerSkill: 'B',
            targetCT: ['A', 'B', 'C'],
            reduction: 2,
            isPercent: false
        }
    },
    {
        id: 23,
        name: '天元',
        reductions: [
            { skill: 'A', reduction: 20 },
            { skill: 'B', reduction: 20 },
            { skill: 'C', reduction: 20 }
        ]
    },
    {
        id: 26,
        name: '出陣',
        reductions: [],
        special: {
            type: 'periodic',
            trigger_sec: 35,
            targetCT: ['A', 'B', 'C'],
            reduction: 100,
            isPercent: true
        }
    },
    {
        id: 27,
        name: '咲いて',
        reductions: [],
        special: {
            type: 'one-time',
            triggerSkill: 'C',
            targetCT: ['A', 'B', 'C'],
            reduction: 100,
            isPercent: true
        }
    },
    {
        id: 30,
        name: '周年1(25%)',
        reductions: [
            { skill: 'B', reduction: 25 }
        ]
    },
    {
        id: 40,
        name: '周年2(30%)',
        reductions: [
            { skill: 'B', reduction: 30 }
        ]
    },
    {
        id: 100,
        name: '二段20%',
        reductions: [
            { skill: 'B', reduction: 20 }
        ]
    },
    {
        id: 140,
        name: '初段22%',
        reductions: [
            { skill: 'A', reduction: 22 }
        ]
    },
    {
        id: 150,
        name: '三段22%',
        reductions: [
            { skill: 'C', reduction: 22 }
        ]
    }
];

const ctTemplates = {
    'standard': { A: 15, B: 15, C: 90 },
    'standard_yukaura': { A: 15, B: 15, C: 90 },
    'proxied_long': { A: 20, B: 20, C: 95 },
    'proxied_short': { A: 20, B: 20, C: 35 },
    'proxied_shortest': { A: 20, B: 20, C: 30 },
    'standard_variant': { A: 15, B: 15, C: 45 }
};

const characters = [
    {
        id: 1,
        name: 'アクタ［歩みゆく道］',
        ctType: 'standard',
        maxMirrors: 4,
        passive: { type: 'periodic', interval: 38, target: 'all', reduction: 100 },
        skills: {
            A: { type: 'cooperative' },
            B: { type: 'cooperative' },
            C: { type: 'cooperative' }
        }
    },
    {
        id: 2,
        name: 'アリエ［泰安縁日］',
        ctType: 'standard',
        maxMirrors: 2,
        passive: { type: 'none' },
        skills: {
            A: { type: 'none' },
            B: { type: 'none' },
            C: { type: 'reduction', target: 'all', skills: ['A', 'B'], reduction: 100, isPercent: true }
        }
    },
    {
        id: 3,
        name: 'ハク',
        ctType: 'standard',
        maxMirrors: 2,
        passive: { type: 'none' },
        skills: {
            A: { type: 'none' },
            B: { type: 'none' },
            C: { type: 'reduction', target: 'other', skills: ['A', 'B', 'C'], reduction: 89, isPercent: true }
        }
    },
    {
        id: 4,
        name: 'ハク［旗長代理］',
        ctType: 'proxied_long',
        maxMirrors: 2,
        passive: { type: 'none' },
        skills: {
            A: { type: 'reduction', target: 'all', skills: ['A'], reduction: 25, isPercent: true },
            B: { type: 'reduction', target: 'all', skills: ['B'], reduction: 25, isPercent: true },
            C: { type: 'reduction', target: 'self', skills: ['A', 'B', 'C'], reduction: 89, isPercent: true }
        }
    },
    {
        id: 5,
        name: 'ミコト',
        ctType: 'standard',
        maxMirrors: 2,
        passive: { type: 'none' },
        skills: {
            A: { type: 'cooperative' },
            B: { type: 'cooperative' },
            C: { type: 'cooperative' }
        }
    },
    {
        id: 6,
        name: 'スガオロ',
        ctType: 'standard',
        maxMirrors: 2,
        passive: { type: 'none' },
        skills: {
            A: { type: 'cooperative' },
            B: { type: 'cooperative' },
            C: { type: 'cooperative' }
        }
    },
    {
        id: 11,
        name: 'ライコウ',
        ctType: 'standard',
        maxMirrors: 2,
        passive: { type: 'none' },
        skills: {
            A: { type: 'none' },
            B: { type: 'none' },
            C: { type: 'reduction', target: 'all', skills: ['A', 'B'], reduction: 100, isPercent: true }
        }
    },
    {
        id: 12,
        name: 'アサト',
        ctType: 'standard',
        maxMirrors: 4,
        passive: { type: 'none' },
        skills: {
            A: { type: 'cooperative' },
            B: { type: 'cooperative' },
            C: { type: 'reduction', target: 'other', skills: ['A', 'B', 'C'], reduction: 89, isPercent: true }
        }
    },
    {
        id: 13,
        name: 'ネオンセノン',
        ctType: 'proxied_long',
        maxMirrors: 2,
        passive: { type: 'none' },
        skills: {
            A: { type: 'none' },
            B: { type: 'reduction', target: 'all', skills: ['A', 'B'], reduction: 2, isPercent: false },
            C: { type: 'none' },
        }
    },
    {
        id: 14,
        name: 'シュクレ［水底の響奏］',
        ctType: 'standard',
        maxMirrors: 2,
        passive: { type: 'none' },
        skills: {
            A: { type: 'cooperative' },
            B: { type: 'cooperative-reduction' , skills: ['C'], reduction: 50, isPercent: false },
            C: { type: 'none' },
        }
    },
    {
        id: 15,
        name: 'アルテオルト［B.N.M］',
        ctType: 'proxied_short',
        maxMirrors: 2,
        passive: { type: 'periodic', interval: 40, target: 'all', reduction: 100 },
        skills: {
            A: { type: 'none' },
            B: { type: 'none' },
            C: { type: 'none' },
        }
    },
    {
        id: 16,
        name: 'ホオズキ［恋風浪漫］',
        ctType: 'standard',
        maxMirrors: 2,
        passive: { type: 'periodic', interval: 40, target: 'all', reduction: 100 },
        skills: {
            A: { type: 'none' },
            B: { type: 'none' },
            C: { type: 'none' },
        }
    },
    {
        id: 17,
        name: 'ユカウラ［久遠の子守唄］',
        ctType: 'standard_yukaura',
        maxMirrors: 2,
        passive: { type: 'none' },
        skills: {
            A: { type: 'none' },
            B: { type: 'none' },
            C: { type: 'time_compress_10' },
        }
    }
];
