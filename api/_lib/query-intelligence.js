// ── Synonym / expansion dictionary ───────────────────────────────────────
const SYNONYMS = new Map([
  // Common names → scientific + related terms
  ["st john's wort",   'Hypericum perforatum hypericin hyperforin'],
  ["st. john's wort",  'Hypericum perforatum hypericin hyperforin'],
  ['hypericum',        'Hypericum perforatum hypericin hyperforin'],
  ['garlic',           'Allium sativum allicin allyl sulfide organosulfur'],
  ['turmeric',         'Curcuma longa curcumin curcuminoids diferuloylmethane'],
  ['ginger',           'Zingiber officinale gingerol shogaol zingerone'],
  ['green tea',        'Camellia sinensis epigallocatechin EGCG catechin polyphenol'],
  ['black seed',       'Nigella sativa thymoquinone thymohydroquinone carvacrol'],
  ['black cumin',      'Nigella sativa thymoquinone thymohydroquinone'],
  ['ginkgo',           'Ginkgo biloba flavonoids terpenoids bilobalide ginkgolides'],
  ['ginseng',          'Panax ginseng ginsenosides panaxadiol saponins'],
  ['echinacea',        'Echinacea purpurea alkylamides polysaccharides cichoric acid'],
  ['milk thistle',     'Silybum marianum silymarin silybin flavonolignan'],
  ['valerian',         'Valeriana officinalis valerenic acid isovaleric valeropetriates'],
  ['ashwagandha',      'Withania somnifera withanolides adaptogens'],
  ['moringa',          'Moringa oleifera isothiocyanates glucosinolates moringin'],
  ['pomegranate',      'Punica granatum punicalagins ellagic acid urolithin'],
  ['resveratrol',      'resveratrol stilbene Vitis vinifera polyphenol sirtuin'],
  ['quercetin',        'quercetin flavonol bioavailability polyphenol anti-inflammatory'],
  ['curcumin',         'curcumin Curcuma longa anti-inflammatory NF-kB turmeric'],
  ['artemisinin',      'artemisinin Artemisia annua antimalarial artesunate artemether'],
  ['cinnamon',         'Cinnamomum verum cinnamaldehyde cinnamic acid cassia'],
  ['licorice',         'Glycyrrhiza glabra glycyrrhizin glycyrrhizinic acid'],
  ['elderberry',       'Sambucus nigra anthocyanins flavonoids immunostimulant'],
  ['berberine',        'berberine Berberis alkaloid isoquinoline anti-diabetic'],
  ['colchicine',       'colchicine Colchicum autumnale alkaloid gout'],
  ['taxol',            'paclitaxel Taxus brevifolia taxane anticancer'],
  ['vincristine',      'vincristine Catharanthus roseus vinca alkaloid chemotherapy'],
  // Drug interaction terms
  ['interaction',      'drug interaction pharmacokinetic herb-drug CYP enzyme'],
  ['herb drug',        'herb-drug interaction pharmacokinetic inhibitor inducer'],
  ['warfarin',         'warfarin anticoagulant bleeding INR coumarin antiplatelet'],
  // Study design abbreviations
  ['rct',              'randomized controlled trial placebo-controlled double-blind'],
  ['sr',               'systematic review meta-analysis evidence synthesis'],
  ['copd',             'chronic obstructive pulmonary disease bronchitis emphysema'],
  ['t2dm',             'type 2 diabetes mellitus insulin resistance hyperglycemia'],
  ['cvd',              'cardiovascular disease heart failure coronary artery disease'],
  ['htn',              'hypertension high blood pressure antihypertensive'],
  ['ibd',              'inflammatory bowel disease Crohn colitis'],
  // Mechanism terms
  ['anti-inflammatory','anti-inflammatory anti-inflammation COX prostaglandin NF-kB cytokine'],
  ['antioxidant',      'antioxidant reactive oxygen species ROS free radical superoxide'],
  ['anticancer',       'anticancer antitumor cytotoxic apoptosis cancer tumor'],
  ['antimicrobial',    'antimicrobial antibacterial antifungal MIC bactericidal'],
  ['antiviral',        'antiviral antivirus viral inhibition replication'],
]);

// ── Stopwords to remove from key-term extraction ─────────────────────────
const STOPWORDS = new Set([
  'a','an','the','in','on','at','of','for','to','by','with',
  'and','or','not','is','are','was','were','be','has','have',
  'do','does','did','that','this','those','these','it','its',
  'about','from','between','among','study','studies','review',
  'effect','effects','role','use','using','based','related',
  'new','novel','recent','current','potential','possible',
  'human','patient','patients','clinical','clinical trial',
  'treatment','therapy','therapeutic','versus','compared',
]);

// ── Concept expansion map — expands single concept to related cluster ────
const CONCEPT_EXPANSIONS = new Map([
  ['cancer',       'cancer tumor neoplasm carcinoma malignant oncology'],
  ['diabetes',     'diabetes mellitus insulin glucose glycemic hyperglycemia'],
  ['inflammation', 'inflammation inflammatory cytokines TNF interleukin NF-kB'],
  ['infection',    'infection bacterial viral fungal antimicrobial antibiotic'],
  ['pain',         'pain analgesic nociception anti-nociceptive'],
  ['anxiety',      'anxiety anxiolytic GABA benzodiazepine stress'],
  ['depression',   'depression antidepressant serotonin dopamine SSRI'],
  ['liver',        'liver hepatic hepatoprotective hepatotoxicity ALT AST'],
  ['kidney',       'kidney renal nephrotoxicity creatinine GFR'],
  ['heart',        'heart cardiac cardioprotective myocardial ischemia'],
  ['alzheimer',    'Alzheimer dementia neurodegeneration amyloid tau cognitive'],
  ['parkinson',    'Parkinson dopaminergic neurodegeneration alpha-synuclein'],
  ['obesity',      'obesity adipose adipogenesis leptin adipokine BMI metabolic'],
]);

// ── Intent detection ──────────────────────────────────────────────────────
export function detectIntent(query) {
  const q = query.toLowerCase();
  if (/interaction|herb.drug|drug.drug|combined|combination/i.test(q)) return 'interaction';
  if (/mechanism|pathway|signaling|molecular|how does|mode of action/i.test(q)) return 'mechanism';
  if (/clinical|trial|rct|patient|human|efficacy|safety|dose/i.test(q)) return 'clinical';
  if (/in vitro|cell|cytotoxic|ic50|ic 50/i.test(q)) return 'in_vitro';
  if (/review|overview|systematic|meta/i.test(q)) return 'review';
  return 'general';
}

// ── Query normalization pipeline ─────────────────────────────────────────
export function normalizeQuery(raw) {
  let q = raw.trim().toLowerCase();

  // Always preserve the raw original words (before synonym replacement)
  // so we never lose the user's intent in relevance matching
  const rawTokens = raw.trim().toLowerCase()
    .split(/\s+/)
    .filter(w => w.length > 1)
    .map(w => w.replace(/[^\w-]/g, ''));

  // Apply synonym expansions
  const expansions = [];
  for (const [key, expansion] of SYNONYMS) {
    if (q.includes(key)) {
      q = q.replace(key, expansion);
      expansions.push(...expansion.split(' '));
    }
  }

  // Apply concept expansions
  for (const [concept, cluster] of CONCEPT_EXPANSIONS) {
    if (q.includes(concept)) {
      expansions.push(...cluster.split(' '));
    }
  }

  // Remove stopwords from individual tokens (keep phrase intact for ES)
  const tokens = q.split(/\s+/).filter(w => w.length > 1 && !STOPWORDS.has(w));
  const cleaned = tokens.join(' ');

  // keyTerms = raw user words + expanded tokens (min length 2, not just >3)
  // This ensures "cancer", "pain", short terms still match
  const keyTerms = [...new Set([
    ...rawTokens.filter(w => w.length >= 2 && !STOPWORDS.has(w)),
    ...tokens.filter(w => w.length > 3),
  ])];

  // All expansion terms for relevance filtering
  const allTerms = [...new Set([
    ...keyTerms,
    ...expansions.filter(w => w.length > 2 && !STOPWORDS.has(w)),
  ])];

  return {
    original: raw.trim(),
    normalized: cleaned,
    keyTerms,
    allTerms,
    intent: detectIntent(raw),
    expanded: expansions.length > 0,
  };
}

// ── Domain boost weights ─────────────────────────────────────────────────
export const DOMAIN_BOOST = {
  'Pharmacognosy':   1.20,
  'Natural Products': 1.15,
  'Phytochemistry':  1.10,
  'Pharmacology':    1.05,
  'Pharmaceutics':   1.0,
  'Biology':         0.95,
};

// ── Content-type priority weights ─────────────────────────────────────────
export const CONTENT_TYPE_WEIGHT = {
  'Guideline':    1.30,
  'Clinical Trial': 1.20,
  'Meta-analysis': 1.20,
  'Systematic Review': 1.15,
  'RCT':          1.15,
  'Article':      1.0,
  'Book Chapter': 0.90,
  'Patent':       0.70,
  'Other':        0.85,
};
