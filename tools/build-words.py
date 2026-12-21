# Builds words.txt: ENABLE (public domain) plus everyday words from SCOWL. Usage: words.py <enable1.txt> <scowl json dir> <out>
import json,re,sys
en,sc,out=sys.argv[1:]
E={w.strip() for w in open(en)}
def j(f): return {w for w in json.load(open(f'{sc}/{f}.json')) if re.fullmatch('[a-z]{2,13}',w)}
tier={}
for n,t in ((10,1),(20,1),(35,2),(40,2),(50,3),(55,3),(60,3)):
    for d in ('english','american'):
        for w in j(f'{d}-words-{n}'): tier.setdefault(w,t)
MODERN='''qi qis za zas ok ew oi ki kis email emails emailed emailing blog blogs blogged blogger bloggers blogging selfie selfies
app apps emoji emojis wifi online website websites vlog vlogs podcast podcasts texted texting hoodie hoodies sudoku smoothie
babysit babysits babysat babysitting bookmarked ceasefire ceasefires childcare dumpster dumpsters firewall firewalls flowerbed
flowerbeds fest fests goodnight lifespan lifespans lampshade lampshades lunchbox healthcare multi newbie newbies pizzazz punchline
sandcastle sandcastles skateboarded toolbar toolkit trashcan wannabe wannabes hardliner outsource outsourced noticeboard
smoothies latte lattes internet laptop laptops download downloads upload uploads webcam webcams pho phos'''.split()
words={w for w in E if 2<=len(w)<=13}|set(MODERN)
for w in MODERN: tier.setdefault(w,3)
extra=[w for w,t in tier.items() if t<=2 and w not in words]
print('common words not in ENABLE',len(extra)); print(' '.join(sorted(extra)))
RUDE=re.compile('''^(fuck|motherfuck|shit|bullshit|horseshit|cunt|nigg(er|a)|faggot|fag(s|gy|got.*|gotry)?$|kike|spic(s|k|ks)?$|chink(s)?$|gook(s)?$|wetback|dago(s|es)?$|wop(s)?$|coon(s)?$|darky|darkies|darkey|honky|honkie|honkey|dyke(s|y)?$|lesbo|homo(s)?$|tranny|trannies|retard(s|ed)?$|spaz|whore|slut|bitch|bastard|cock(s)?$|cocksuck|dick(s|head.*)?$|prick(s)?$|twat|piss|pussy|pussies$|tit(s|ty|ties)$|titty|boob|asshole|arsehole|ass$|asses$|arse(s)?$|dumbass|jackass|wank|jism|jizz|cum(s)?$|dildo|penis|penes$|vagina|clit|scrotum|anus|anal(ly)?$|rectum|semen$|sperm|orgasm|rape(d|s|r|rs)?$|raping|rapist|molest|incest|porn|sex(es|ed|y|ier|iest|ily|ual.*|ing)?$|horny|erection|ejaculat|masturbat|fellat|cunniling|sodom|bugger|jew(s|ed|ing|ess.*)?$|gyp(s|ped|per|ping|pers)?$|squaw|redskin|papist|goy|shiksa|shegetz|negro|mulatto|heroin(s)?$|suicid|nazi|turd|crap(s|py|ped|per)?$|poop|fart|damn|bollock|poof(s|ter.*|tah.*)?$|queer|cripple|jap(s)?$|abo(s)?$|boche|gringo|haole|shkotzim|spade?$|pickaninny|piccanin|bimbo|floozy|hooker|hymen|pube(s)?$|pubic|tosser|git$)''')
n=0
with open(out,'w') as f:
    for w in sorted(words):
        r=bool(RUDE.match(w)); n+=r
        t=5 if r else tier.get(w,4)
        f.write(w+('' if t==4 else str(t))+'\n')
print(len(words),'rude',n,{k:sum(tier.get(w,4)==k for w in words) for k in (1,2,3,4)})
