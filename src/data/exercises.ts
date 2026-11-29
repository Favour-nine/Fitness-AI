import type { Exercise, Pattern } from '../lib/types';

/** id, name, movement pattern, equipment (alternatives split by "|", every letter in a group is needed),
 * joint stress codes (K knee, S shoulder, B lower back, W wrist, A ankle, H hip, N neck, J jumping), level 1-3, isHold */
type Row = [string, string, Pattern, string, string, number, number?];
const RAW: Row[] = [
['bwsq','Bodyweight squat','sq','n','K',1],['sts','Sit-to-stand squat (to a chair)','sq','n','',1],['gsq','Goblet squat','sq','d|k','KH',1],['bsq','Barbell back squat','sq','b','KBH',2],['fsq','Barbell front squat','sq','b','KW',3],['lpr','Leg press','sq','m','K',1],
['gb','Glute bridge','hi','n','',1],['slgb','Single-leg glute bridge','hi','n','',2],['hthr','Barbell hip thrust','hi','be','',2],['rdl','Dumbbell Romanian deadlift','hi','d|k','B',1],['brdl','Barbell Romanian deadlift','hi','b','B',2],['dl','Conventional deadlift','hi','b','B',3],['kbs','Kettlebell swing','hi','k','B',2],['bgm','Band good morning','hi','r','B',1],['lcurl','Lying leg curl','hi','m','',1],
['rl','Reverse lunge','lu','n','KH',1],['dbl','Dumbbell walking lunge','lu','d','KH',2],['bss','Bulgarian split squat','lu','n|d','KH',2],['stu','Step-up','lu','n|d','K',1],
['pu','Push-up','ph','n','W',1],['ipu','Incline push-up (hands on a bench or worktop)','ph','n','',1],['dbp','Dumbbell bench press','ph','de','S',1],['bp','Barbell bench press','ph','be','S',2],['cpr','Machine chest press','ph','m','',1],['bcp','Band chest press','ph','r','',1],
['pike','Pike push-up','pv','n','SWN',2],['dbo','Seated dumbbell shoulder press','pv','d','S',1],['ohp','Standing overhead press','pv','b','SB',2],['lmp','Half-kneeling landmine press','pv','b','',2],['dlr','Dumbbell lateral raise','pv','d','',1],['blr','Band lateral raise','pv','r','',1],
['dbr','One-arm dumbbell row','rh','d|k','',1],['bor','Barbell bent-over row','rh','b','B',2],['crow','Seated cable row','rh','m','',1],['brow','Band row','rh','r','',1],['trow','Inverted row under a sturdy table','rh','n','',2],['fp','Face pull','rh','r|m','',1],
['pullup','Pull-up','rv','p','S',3],['npu','Negative pull-up','rv','p','S',2],['lpd','Lat pulldown','rv','m','',1],['bpd','Band lat pulldown','rv','r','',1],
['plank','Plank','co','n','W',1,1],['fplank','Forearm plank','co','n','',1,1],['dbug','Dead bug','co','n','',1],['sp','Side plank (each side)','co','n','S',1,1],['bd','Bird dog','co','n','',1],['pallof','Pallof press','co','r|m','',1],['hlr','Hanging knee raise','co','p','S',2],['fc','Farmer carry','co','d|k','',1,1],
['curl','Dumbbell biceps curl','ac','d','',1],['bcurl','Band biceps curl','ac','r','',1],['tri','Overhead dumbbell triceps extension','ac','d','S',1],['tpd','Cable triceps pushdown','ac','m','',1],['dip','Bench dip','ac','e|n','SW',1],['calf','Standing calf raise','ac','n','A',1],
['jj','Jumping jacks','ca','n','JKA',1],['mc','Mountain climbers','ca','n','W',1],['bur','Burpees','ca','n','JKWA',2],['hk','High knees','ca','n','JKA',1],['sqj','Squat jumps','ca','n','JKA',2],['skw','Skater hops','ca','n','JKA',2],['kbsw','Kettlebell swings','ca','k','B',2],['shb','Shadow boxing','ca','n','',1],['mp','Marching with punches','ca','n','',1],['bikes','Bike sprint','ca','m','',1],['rows','Rowing machine sprint','ca','m','B',1],['spbur','Step-back burpee (no jump)','ca','n','W',1],['sqp','Squat to press (light dumbbells)','ca','d','KS',1]
];

export const EX: Exercise[] = RAW.map(([id, name, pat, eq, st, lv, hold]) => ({ id, name, pat, eq, st, lv, hold: !!hold }));
export const EXI: Record<string, Exercise> = Object.fromEntries(EX.map((e) => [e.id, e]));

/** Warm-up, cool-down and mobility moves: [name, joint stress codes] */
type Move = [string, string];
export const WARM: Move[] = [['Easy march or jog on the spot, 90 s',''],['Arm circles','S'],['Hip circles',''],['Cat-cow',''],['Leg swings','H'],["World's greatest stretch",'KH'],['Inchworms','W'],['Band pull-aparts or wall angels',''],['Slow bodyweight squats','K'],['Glute bridges','']];
export const COOL: Move[] = [["Child's pose",'K'],['Standing hamstring stretch','B'],['Kneeling hip flexor stretch','K'],['Figure-four glute stretch',''],['Doorway chest stretch','S'],['Cross-body shoulder stretch','S'],['Calf stretch against a wall',''],['Standing quad stretch',''],['Slow breathing: 4 s in, 6 s out','']];
export const MOB: Move[] = [['90/90 hip switches','KH'],['Thoracic rotations',''],['Cat-cow',''],['Deep squat hold','K'],['Ankle rocks','A'],['Thread the needle','S'],['Kneeling hip flexor stretch','K'],['Wall slides','S'],['Pigeon stretch','KH'],['Neck half circles','N'],['Glute bridge with 3 s hold',''],['Side-lying open book','']];

export const CUES: Record<string, string[]> = {
bwsq:['Feet shoulder-width apart, toes turned out slightly.','Sit your hips back and down, knees tracking over your toes, chest up.','Go as low as you can with heels down, then drive up through your whole foot.'],
sts:['Stand in front of a sturdy chair, feet hip-width apart.','Sit back slowly until you lightly touch the seat.','Lean forward a little and stand up without using your hands.'],
gsq:['Hold one weight upright against your chest, elbows tucked in.','Squat down between your knees, keeping your chest tall.','Pause at the bottom, then drive up through your heels.'],
bsq:['Rest the bar across your upper back, not your neck. Grip just outside your shoulders.','Brace your core, then sit down and slightly back with your knees pushing out over your toes.','Reach thighs parallel or a little lower, then stand up with the bar over mid-foot. Use safety bars.'],
fsq:['Rest the bar on the front of your shoulders, elbows high.','Squat straight down, keeping your torso upright.','Drive up, leading with your elbows.'],
lpr:['Sit with your back flat on the pad, feet shoulder-width on the plate.','Lower until your knees reach about 90°, without your lower back lifting.','Press back up without snapping your knees straight.'],
gb:['Lie on your back, knees bent, feet flat near your hips.','Squeeze your glutes and lift your hips until knees, hips and shoulders line up.','Pause 1–2 seconds at the top, then lower with control.'],
slgb:['Set up like a glute bridge, then straighten one leg.','Drive through the planted heel to lift your hips, keeping them level.','Lower slowly. Do all reps, then switch legs.'],
hthr:['Rest your upper back on a bench with the bar padded across your hips.','Tuck your chin and drive your hips up until your body is flat from knees to shoulders.','Squeeze your glutes at the top, then lower under control.'],
rdl:['Stand tall holding the weights in front of your thighs, knees soft.','Push your hips back and slide the weights down your legs with a flat back.','Stop at a strong hamstring stretch (around mid-shin), then squeeze your glutes to stand.'],
brdl:['Stand tall with the bar against your thighs, knees soft.','Push your hips back and slide the bar down your legs, back flat.','Stop at a strong hamstring stretch, then drive your hips forward to stand.'],
dl:['Feet hip-width, bar over the middle of your feet. Grip just outside your knees.','Brace hard with your chest up and back flat, then push the floor away.','Keep the bar close to your legs as you stand tall, then lower it the same way.'],
kbs:['Hike the kettlebell back between your legs, hinging at the hips.','Snap your hips forward to float the bell to chest height, arms relaxed.','Let it swing back and hinge again. The power comes from your hips, not your arms.'],
bgm:['Stand on the band and loop it behind your upper back.','With soft knees and a flat back, hinge forward from the hips.','Squeeze your glutes to return to standing.'],
lcurl:['Lie face down with the pad just above your heels.','Curl your heels towards your glutes without lifting your hips.','Lower slowly over 2–3 seconds.'],
rl:['Stand tall, then take a big step back with one foot.','Lower until both knees bend to about 90°, back knee just off the floor.','Push through your front heel to return. Alternate legs.'],
dbl:['Hold a dumbbell at each side.','Step forward into a lunge, both knees at about 90°.','Push up and bring your back foot through into the next step.'],
bss:['Stand a stride in front of a bench and rest the top of your back foot on it.','Lower straight down until your front thigh is about parallel to the floor.','Drive up through your front foot. Finish all reps, then switch legs.'],
stu:['Place your whole foot on a sturdy step or box.','Drive through that heel and stand up tall on the step.','Step down slowly. Alternate legs or do one side at a time.'],
pu:['Hands just wider than your shoulders, body straight from head to heels.','Lower your chest to just above the floor, elbows about 45° from your body.','Push the floor away to return, keeping your core tight. Drop to your knees if needed.'],
ipu:['Hands on a bench or worktop, body in one straight line.','Lower your chest to the edge, elbows at about 45°.','Push back up. The lower the surface, the harder it gets.'],
dbp:['Lie on a bench with a dumbbell in each hand above your chest.','Lower them to the sides of your chest, elbows about 45°.','Press back up until your arms are straight.'],
bp:['Lie with your eyes under the bar, feet flat and shoulder blades squeezed together.','Lower the bar to your mid-chest with control.','Press it back up over your shoulders. Use a spotter or safety arms for heavy sets.'],
cpr:['Set the seat so the handles line up with your mid-chest.','Press the handles forward until your arms are straight.','Return slowly, stopping before the weight stack touches down.'],
bcp:['Anchor the band behind you at chest height.','Step forward until it is tight, hands at your chest.','Press forward until your arms are straight, then return slowly.'],
pike:['Start in a push-up position, then walk your feet in and lift your hips high.','Bend your elbows to lower the top of your head towards the floor.','Press back up, keeping your hips high throughout.'],
dbo:['Sit tall with the dumbbells at shoulder height, palms forward.','Press straight up until your arms are extended.','Lower back to shoulder height with control.'],
ohp:['Rest the bar on the front of your shoulders, grip just outside shoulder-width.','Squeeze your glutes and press the bar straight up, moving your head back slightly.','Finish with the bar over your mid-foot, then lower with control.'],
lmp:['Hold the end of the landmine bar at your shoulder (kneeling on one knee or standing).','Press the bar up and forward until your arm is straight.','Lower slowly and keep your ribs down.'],
dlr:['Stand holding light dumbbells at your sides.','Raise your arms out to the sides to shoulder height, elbows slightly bent.','Lower slowly. Lead with your elbows, not your hands.'],
blr:['Stand on the band, holding an end in each hand.','Raise your arms out to the sides to shoulder height, elbows slightly bent.','Lower slowly. Lead with your elbows.'],
dbr:['Put one hand (and knee, if you like) on a bench, back flat.','Pull the dumbbell up towards your hip, elbow close to your side.','Lower until your arm is straight. Finish one side, then switch.'],
bor:['Hinge forward to about 45° with a flat back, bar hanging at arm\'s length.','Pull the bar to your lower ribs, squeezing your shoulder blades.','Lower with control, holding your back position.'],
crow:['Sit tall with feet on the plate, knees slightly bent.','Pull the handle to your stomach, squeezing your shoulder blades together.','Let your arms straighten slowly without rounding your back.'],
brow:['Anchor the band at chest height in front of you.','Pull your hands to your ribs, squeezing your shoulder blades.','Return slowly to straight arms.'],
trow:['Lie under a sturdy table and grip the edge, heels on the floor.','Keep your body straight and pull your chest up towards the edge.','Lower slowly. Make sure the table can take your weight first.'],
fp:['Set the band or rope at face height in front of you.','Pull towards your forehead, elbows high and wide.','Pause, then return slowly.'],
pullup:['Hang from the bar, hands just wider than your shoulders.','Pull your chest towards the bar until your chin clears it.','Lower all the way down under control.'],
npu:['Jump or step up so your chin is above the bar.','Lower yourself as slowly as you can, over 3–5 seconds.','Step back up and repeat.'],
lpd:['Sit with your thighs under the pads, wide grip on the bar.','Pull the bar down to your upper chest, leaning back slightly.','Let it rise slowly until your arms are straight.'],
bpd:['Anchor the band high above you.','Pull your elbows down towards your ribs.','Return slowly overhead.'],
plank:['Hands under your shoulders, body straight from head to heels.','Squeeze your glutes and brace your stomach.','Breathe steadily. Stop the set if your hips sag.'],
fplank:['Forearms on the floor, elbows under your shoulders.','Lift your hips so your body forms one straight line.','Hold and breathe slowly. Don\'t let your lower back arch.'],
sp:['Lie on your side, elbow under your shoulder, feet stacked.','Lift your hips so your body is straight.','Hold, then switch sides. Bend your knees to make it easier.'],
dbug:['Lie on your back, arms up, knees bent at 90° above your hips.','Press your lower back into the floor, then lower one arm and the opposite leg.','Return and switch sides, moving slowly.'],
bd:['Start on your hands and knees, back flat.','Reach one arm forward and the opposite leg back until they are level with your body.','Pause, return and switch, without twisting your hips.'],
pallof:['Stand side-on to the anchor, holding the band at your chest.','Press your hands straight out and resist being pulled round.','Hold 2 seconds, return, and train both sides.'],
hlr:['Hang from the bar with straight arms.','Bring your knees up towards your chest without swinging.','Lower slowly back to a still hang.'],
fc:['Pick up a heavy weight in each hand.','Walk tall with short steps, shoulders back and core braced.','Put the weights down with a flat back when your grip starts to fade.'],
curl:['Stand with the dumbbells at your sides, palms forward.','Curl the weights up, keeping your elbows by your sides.','Lower slowly to straight arms.'],
bcurl:['Stand on the band, holding the ends with palms forward.','Curl your hands up, keeping your elbows by your sides.','Lower slowly to straight arms.'],
tri:['Hold one dumbbell overhead with both hands.','Lower it behind your head by bending your elbows, elbows pointing up.','Straighten your arms to return.'],
tpd:['Face the cable with your elbows tucked at your sides.','Push the handle down until your arms are straight.','Return slowly to about 90°.'],
dip:['Hands on the edge of a bench or sturdy chair behind you, legs out in front.','Bend your elbows to lower your hips towards the floor.','Press back up, keeping your shoulders away from your ears.'],
calf:['Stand tall, holding a wall for balance.','Rise up onto the balls of your feet as high as you can.','Lower slowly until your heels are back down.'],
jj:['Start with feet together, arms by your sides.','Jump your feet out as your arms swing overhead.','Jump back in, landing softly.'],
mc:['Start in a high plank.','Drive one knee towards your chest, then quickly switch legs.','Keep your hips level and your shoulders over your hands.'],
bur:['Squat down and place your hands on the floor.','Jump or step your feet back to a plank, then back in.','Stand and jump up, reaching overhead.'],
hk:['Run on the spot, bringing your knees up to hip height.','Pump your arms and stay on the balls of your feet.','Keep your chest up and land lightly.'],
sqj:['Squat down with your arms back.','Jump straight up, swinging your arms.','Land softly and go straight into the next squat.'],
skw:['Leap sideways from one foot to the other.','Land softly on the outside foot, swinging the other leg behind.','Keep your chest up and move with control.'],
kbsw:['Hike the kettlebell back between your legs, hinging at the hips.','Snap your hips forward to float the bell to chest height.','Keep a steady rhythm for the whole interval.'],
shb:['Stand with one foot forward, hands up by your chin.','Throw quick straight punches, turning your hips into each one.','Bring each hand straight back to guard and keep moving.'],
mp:['March on the spot, bringing each knee up.','Punch forward with the opposite arm.','Keep a steady rhythm. No jumping needed.'],
bikes:['Set the seat so your knee is slightly bent at the bottom of the pedal stroke.','Sprint hard against the resistance for the work interval.','Ease right off during the rest.'],
rows:['Push with your legs first, then lean back, then pull the handle to your ribs.','Return in reverse: arms, body, then legs.','Keep your back straight and core braced.'],
spbur:['Squat down and place your hands on the floor.','Step your feet back to a plank one at a time, then step them back in.','Stand up tall. No jumping needed.'],
sqp:['Hold the dumbbells at your shoulders and squat down.','Drive up and press the weights overhead in one movement.','Lower them to your shoulders as you drop into the next squat.']};

export const demoUrl = (name: string) =>
  'https://www.youtube.com/results?search_query=' +
  encodeURIComponent('how to do ' + name.replace(/\s*\(.*?\)/g, '') + ' exercise proper form');

export const PATTERN_NAMES: Record<Pattern, string> = {
  sq: 'Squats', hi: 'Hinges and glutes', lu: 'Lunges and single-leg', ph: 'Chest pushes', pv: 'Shoulder presses',
  rh: 'Rows', rv: 'Pull-downs and pull-ups', co: 'Core', ac: 'Arms and calves', ca: 'Cardio and HIIT moves',
};
