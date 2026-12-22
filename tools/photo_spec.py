# -*- coding: utf-8 -*-
"""동작별 이미지 프롬프트 사양.
L: 레이아웃 h2(4:3 좌우 2칸) h3(21:9 좌우 3칸) v2(3:4 위아래 2칸) v3(9:16 위아래 3칸) g4(4:3 2x2) one(4:3 한 장)
V: side(오른쪽 옆모습, 화면 오른쪽을 봄) front(정면) angle(앞쪽 45도)
P: 칸별 자세, M: 강조 근육(영문), prop: 소품
map: 앱 키프레임(an.k 순서) → [칸 번호, 좌우반전]"""

LAYOUT = {
    'h2': ('4:3', 2, "Two side-by-side panels of equal size, separated by a thin white vertical line"),
    'h3': ('21:9', 3, "Three side-by-side panels of equal size, separated by thin white vertical lines"),
    'v2': ('3:4', 2, "Two panels of equal size stacked vertically, separated by a thin white horizontal line"),
    'v3': ('9:16', 3, "Three panels of equal size stacked vertically, separated by thin white horizontal lines"),
    'g4': ('4:3', 4, "Four panels of equal size in a 2 by 2 grid, separated by thin white lines, read left to right then top to bottom"),
    'one': ('4:3', 1, "A single photograph"),
}
POSN = {
    'h2': ['Left panel', 'Right panel'], 'h3': ['Left panel', 'Middle panel', 'Right panel'],
    'v2': ['Top panel', 'Bottom panel'], 'v3': ['Top panel', 'Middle panel', 'Bottom panel'],
    'g4': ['Top-left panel', 'Top-right panel', 'Bottom-left panel', 'Bottom-right panel'], 'one': ['']
}
VIEW = {
    'side': "seen from his right side in a strict side profile (camera perpendicular to his body, he faces toward the right edge of the image)",
    'front': "seen from the front with the camera facing him, his head slightly lowered so his face stays in soft shadow",
    'angle': "seen from a front-side angle of about 45 degrees so the hand position is clearly visible",
    'high': "seen from a high camera angle above and slightly in front of his head, looking down along his body, so the Y shape of his arms is clearly visible",
}
MAN = ("The same athletic Korean man in his early 30s: lean muscular build with clearly defined muscles, short black hair, shirtless, "
       "plain matte black athletic shorts, barefoot, no earphones, no accessories, no tattoos. His face is turned away or in soft shadow, no detailed facial features. ")
SHORT = "very short fitted black running shorts that end high at the top of the thighs, so the thighs are fully visible"
STYLE = ("Photorealistic fitness instruction photograph with real human skin texture and correct anatomy (exactly two arms, two legs, five fingers). "
         "Plain seamless light gray studio background and light gray floor, soft even studio lighting. "
         "Zoomed out so his entire body, including outstretched hands and feet, fits inside {each} with generous empty margin on all sides. ")
SAME = "Every panel uses exactly the same camera angle, camera height, distance and framing; only his body position changes. "
def HL(m, no=None):
    t = (f"The working muscles ({m}) are tinted with a semi-transparent glowing red overlay like an anatomy training app; "
         "all other body parts keep natural skin tone. ")
    if no: t += f"Red appears ONLY on those muscles; the {no} stay natural skin color with no red. "
    return t + "No text, no labels, no arrows, no numbers, no watermark."

CHAIR = "a sturdy plain wooden chair without armrests"
S = {
 'march': dict(L='h2', V='side', ex='marching in place', M='front of the hips (hip flexors) and calves', cam='waist',
   P=["standing on his far (left) leg with the NEAR (right, closest to the camera) knee lifted to hip height, far arm swinging forward and near arm back, elbows bent 90 degrees",
      "standing on his NEAR (right) leg with the FAR (left) knee lifted to hip height behind the near leg, near arm swinging forward and far arm back, elbows bent 90 degrees"],
   map=[[0,0],[0,0],[1,0]]),
 'arm-circles': dict(L='h2', V='front', ex='arm circles', M='shoulders (deltoids)', cam='waist',
   P=["standing tall, feet hip-width apart, both arms extended straight out to the sides at shoulder height, palms down, arms angled slightly upward",
      "standing tall, feet hip-width apart, both arms extended straight out to the sides, palms down, arms angled slightly downward below shoulder height"],
   map=[[0,0],[0,0],[1,0],[1,0]]),
 'torso-twist': dict(L='h2', V='front', ex='standing torso twist', M='sides of the waist (obliques)', cam='waist',
   P=["feet wider than hip-width, hips facing forward, upper body rotated toward his right side, arms bent and held in front of the chest",
      "feet wider than hip-width, hips facing forward, upper body rotated toward his left side, arms bent and held in front of the chest"],
   map=[[0,0],[0,0],[1,0]]),
 'leg-swing': dict(L='h2', V='side', ex='standing leg swing', M='front of the hips (hip flexors), hamstrings and buttocks (glutes)', cam='waist',
   P=["standing on his left leg, right leg swung forward and up to hip height with the knee straight, arms slightly out for balance",
      "standing on his left leg, right leg swung BACKWARD so the right foot is BEHIND his body (toward the left edge of the image) with the knee straight, torso upright, arms slightly out for balance"],
   map=[[0,0],[0,0],[1,0]]),
 'cat-cow': dict(L='v2', V='side', ex='cat-cow stretch', M='back muscles along the spine and the abdominals', cam='low',
   P=["on hands and knees, hands under shoulders, knees under hips, back rounded up toward the ceiling like a cat, head dropped, chin toward chest",
      "on hands and knees, hands under shoulders, knees under hips, back arched downward with belly toward the floor, chest forward, head lifted looking slightly up"],
   map=[[0,0],[1,0]]),
 'inchworm': dict(L='g4', V='side', ex='inchworm walkout', M='hamstrings, shoulders and core', cam='low',
   P=["standing tall, arms at his sides",
      "folded forward from the hips with legs straight, palms flat on the floor just in front of his feet",
      "hands walked forward, hips high, body forming an upside-down V shape, legs straight",
      "high plank, arms straight, hands under the shoulders, body in one straight line from head to heels"],
   map=[[0,0],[1,0],[2,0],[3,0]]),
 'side-bend': dict(L='h2', V='front', ex='standing side bend', M='sides of the torso (obliques and latissimus dorsi)', cam='waist',
   P=["standing tall, feet hip-width apart, arms relaxed at his sides",
      "feet hip-width apart, right arm reaching up and over his head, upper body bending sideways to his left, left hand sliding down his left thigh, hips square"],
   map=[[0,0],[1,0],[1,1]]),
 'chair-squat': dict(L='h2', V='side', ex='chair squat', prop=CHAIR+" placed directly BEHIND him (on the left side of the image, since he faces right), seat facing his back", M='front of the thighs (quadriceps) and buttocks (glutes)', cam='waist',
   P=["standing tall in front of the chair, feet shoulder-width apart, arms extended forward",
      "squatted down with hips pushed back until his buttocks lightly touch the front edge of the chair seat BEHIND him, chest up, back straight, arms extended forward, heels flat"],
   map=[[0,0],[1,0]]),
 'sumo-squat': dict(L='h2', V='front', ex='sumo squat', M='inner thighs (adductors), buttocks (glutes) and front of the thighs (quadriceps)', cam='waist',
   P=["standing with feet about twice shoulder-width apart, toes turned out 45 degrees, hands clasped in front of the chest, torso upright",
      "squatted down until thighs are parallel to the floor, knees pushed out over the toes, torso upright, hands clasped in front of the chest"],
   map=[[0,0],[1,0]]),
 'reverse-lunge': dict(L='h3', V='side', ex='reverse lunge', M='front of the thighs (quadriceps) and buttocks (glutes)', cam='waist',
   P=["standing tall, feet hip-width apart, hands on his hips",
      "right foot stepped back into a lunge, both knees bent 90 degrees, back knee just above the floor, front knee over the ankle, torso upright, hands on hips",
      "left foot stepped back into a lunge, both knees bent 90 degrees, back knee just above the floor, front knee over the ankle, torso upright, hands on hips"],
   map=[[0,0],[1,0],[2,0]]),
 'side-lunge': dict(L='h2', V='front', ex='side lunge', M='inner thighs (adductors), buttocks (glutes) and front of the thighs (quadriceps)', cam='waist',
   P=["standing tall, feet together, hands clasped in front of the chest",
      "wide side lunge toward his right: right knee bent deeply with hips pushed back, left leg straight to the side, both feet flat and pointing forward, chest up, hands clasped in front of the chest"],
   map=[[0,0],[1,0],[1,1]]),
 'split-squat': dict(L='h2', V='side', ex='split squat', M='front of the thighs (quadriceps) and buttocks (glutes)', cam='waist',
   P=["split stance: right foot forward flat, left foot back on the ball of the foot, legs straight, torso upright, hands on hips",
      "same split stance lowered straight down until both knees are bent 90 degrees, back knee just above the floor, torso upright, hands on hips"],
   map=[[0,0],[1,0]]),
 'bulgarian': dict(L='h2', V='side', ex='Bulgarian split squat', prop=CHAIR+" placed behind him", M='front of the thighs (quadriceps) and buttocks (glutes)', cam='waist',
   P=["left foot resting top-down on the chair seat behind him, right foot planted forward on the floor, standing tall, hands on hips",
      "lowered down on the front right leg until the front thigh is parallel to the floor, left foot still on the chair seat, back knee near the floor, torso upright"],
   map=[[0,0],[1,0]]),
 'glute-bridge': dict(L='v2', V='side', ex='glute bridge', M='buttocks (glutes) and hamstrings', cam='low',
   P=["lying on his back, knees bent, feet flat on the floor hip-width apart, arms along his sides, palms down",
      "hips lifted high so knees, hips and shoulders form one straight line, feet flat, arms along his sides pressing the floor"],
   map=[[0,0],[1,0]]),
 'single-bridge': dict(L='v2', V='side', ex='single-leg glute bridge', M='buttocks (glutes) and hamstrings', cam='low',
   P=["lying on his back with his hips resting on the floor: LEFT knee bent about 90 degrees with the left foot flat on the floor, RIGHT leg held straight up off the floor at the same angle as the left thigh, arms along his sides",
      "pushing through the left heel with hips lifted high so shoulders, hips and the bent left knee form one straight line, RIGHT leg held straight in the air in line with the body, arms along his sides"],
   map=[[0,0],[1,0]]),
 'wall-sit': dict(L='one', V='side', ex='wall sit', prop='a plain light gray wall directly behind him', M='front of the thighs (quadriceps) and buttocks (glutes)', cam='waist',
   P=["back flat against the wall in a seated position, thighs parallel to the floor, knees bent 90 degrees above the ankles, arms crossed on the chest"],
   map=[[0,0],[0,0]]),
 'calf-raise': dict(L='h2', V='side', ex='calf raise', M='calves (gastrocnemius and soleus)', cam='knee',
   P=["standing tall, feet hip-width apart, heels on the floor, hands on hips",
      "raised high onto the balls of his feet with heels lifted, body tall and straight, hands on hips"],
   map=[[0,0],[1,0]]),
 'donkey-kick': dict(L='v2', V='side', ex='donkey kick', M='buttocks (gluteus maximus)', cam='low',
   P=["on hands and knees, hands under shoulders, knees under hips, back flat",
      "on hands and knees with the right leg kicked up behind him, knee bent 90 degrees, sole of the foot pushing toward the ceiling, right thigh parallel to the floor, back flat"],
   map=[[0,0],[1,0]]),
 'good-morning': dict(L='h2', V='side', ex='good morning hip hinge', M='hamstrings, buttocks (glutes) and lower back muscles', cam='waist',
   P=["standing tall, feet hip-width apart, hands lightly behind his head with elbows out, knees soft",
      "hinged forward at the hips with a flat back, torso nearly parallel to the floor, hips pushed back, knees slightly bent, hands behind head"],
   map=[[0,0],[1,0]]),
 'jump-squat': dict(L='h2', V='side', ex='jump squat', M='front of the thighs (quadriceps), buttocks (glutes) and calves', cam='waist',
   P=["deep squat with thighs parallel to the floor, chest up, arms swung back behind him",
      "jumping straight up in mid-air, body fully extended, feet off the floor with toes pointed, arms swung down by his sides"],
   map=[[0,0],[1,0]]),
 'wall-pushup': dict(L='h2', V='side', ex='wall push-up', prop='a plain light gray wall in front of him', M='chest (pectoralis major), back of the upper arms (triceps) and front of the shoulders', cam='waist',
   P=["standing a long step away from the wall, palms flat on the wall at shoulder height, arms straight, body leaning in one straight line",
      "elbows bent deeply and pointing down and back, chest only a few centimeters from the wall, body still in one straight line, heels slightly lifted"],
   map=[[0,0],[1,0]]),
 'incline-pushup': dict(L='v2', V='side', ex='incline push-up', prop='a sturdy low bench in front of him', M='chest (pectoralis major), back of the upper arms (triceps), front of the shoulders and core', cam='low',
   P=["hands on the edge of the bench, arms straight, body in one straight diagonal line from head to heels, on his toes",
      "elbows bent so his chest nearly touches the bench edge, body still in one straight diagonal line"],
   map=[[0,0],[1,0]]),
 'knee-pushup': dict(L='v2', V='side', ex='knee push-up', M='chest (pectoralis major), back of the upper arms (triceps) and front of the shoulders', cam='low',
   P=["modified push-up on his KNEES: both knees resting on the floor, lower legs raised with ankles crossed in the air, arms straight, hands under the shoulders, body straight from head to knees",
      "same modified push-up on his KNEES lowered with elbows bent about 45 degrees from the body, chest close to the floor, knees still on the floor, ankles crossed in the air"],
   map=[[0,0],[1,0]]),
 'pushup': dict(L='v2', V='side', ex='push-up', M='chest (pectoralis major), back of the upper arms (triceps), front of the shoulders and core', cam='low',
   P=["high plank on his toes, arms straight, hands directly under the shoulders, body in one straight line from head to heels",
      "lowered with elbows bent and tucked about 45 degrees from the torso, chest a few centimeters above the floor, body still in one straight line"],
   map=[[0,0],[1,0]]),
 'diamond-pushup': dict(L='v2', V='angle', ex='diamond push-up', M='back of the upper arms (triceps) and inner chest', cam='low',
   P=["push-up position with both hands together under the chest, thumbs and index fingers touching to form a diamond shape, arms straight, body in one straight line",
      "lowered with elbows bent close to the body, chest just above the diamond-shaped hands, body still in one straight line"],
   map=[[0,0],[1,0]]),
 'decline-pushup': dict(L='v2', V='side', ex='decline push-up', prop=CHAIR+" behind him", M='upper chest, front of the shoulders and back of the upper arms (triceps)', cam='low',
   P=["feet resting on the chair seat behind him, hands on the floor under the shoulders, arms straight, body in one straight line sloping down toward the head",
      "same position lowered with elbows bent, chest close to the floor, feet still on the chair seat, body straight"],
   map=[[0,0],[1,0]]),
 'pike-pushup': dict(L='v2', V='side', ex='pike push-up', M='shoulders (deltoids), back of the upper arms (triceps) and upper trapezius', cam='low',
   P=["pike position like a downward dog: hands and feet on the floor, hips raised very high as the top point so the body forms a steep upside-down V, arms and legs straight, head between the arms looking back toward the feet",
      "same pike position with elbows bent, top of the head lowered toward the floor just in front of the hands, hips still high"],
   map=[[0,0],[1,0]]),
 'chair-dip': dict(L='h2', V='side', ex='chair triceps dip', prop=CHAIR+" right behind him", M='back of the upper arms (triceps), front of the shoulders and lower chest', cam='waist',
   P=["hands on the front edge of the chair seat behind him with fingers forward, arms straight, legs extended forward with heels on the floor, hips just in front of the seat",
      "elbows bent about 90 degrees pointing straight back, hips lowered toward the floor close to the chair, legs extended, chest up"],
   map=[[0,0],[1,0]]),
 'superman': dict(L='v2', V='side', ex='superman back extension', M='lower back muscles, buttocks (glutes) and upper back', cam='low',
   P=["lying face down on the floor, arms extended straight overhead, legs straight, forehead hovering just above the floor",
      "arms, chest and legs lifted off the floor at the same time, arms extended forward, legs straight, looking at the floor"],
   map=[[0,0],[1,0]]),
 'y-raise': dict(L='v2', V='high', ex='prone Y raise', M='lower trapezius, rhomboids and rear shoulders', cam='low',
   P=["lying face down on the floor, both arms extended forward and diagonally outward in a Y shape resting on the floor, thumbs up, forehead just above the floor, legs straight",
      "same Y shape with BOTH arms lifted together only a few centimeters off the floor at the same low height, arms still pointing forward and outward, chest slightly lifted, shoulder blades squeezed together, legs on the floor"],
   map=[[1,0],[1,0]]),  # 두 칸 카메라 방향이 달라 들어 올린 칸만 씀
 'knee-plank': dict(L='one', V='side', ex='knee forearm plank', M='core (transverse abdominis and rectus abdominis) and shoulder stabilizers', cam='low',
   P=["forearm plank on his knees: forearms on the floor with elbows under the shoulders, knees on the floor, feet lifted, body straight from head to knees"],
   map=[[0,0],[0,0]]),
 'plank': dict(L='one', V='side', ex='forearm plank', M='core (transverse abdominis and rectus abdominis), buttocks (glutes) and shoulder stabilizers', cam='low',
   P=["forearm plank: forearms on the floor with elbows directly under the shoulders, on his toes, body in one straight line from head to heels, hips level"],
   map=[[0,0],[0,0]]),
 'side-plank': dict(L='one', V='front', ex='side plank', M='sides of the waist (obliques) and side of the hip (gluteus medius)', cam='low',
   P=["side plank on his right forearm with the body facing the camera, elbow under the shoulder, feet stacked, hips lifted so the body is one straight line, left arm raised straight up toward the ceiling"],
   map=[[0,0],[0,0]]),
 'shoulder-tap': dict(L='v3', V='side', ex='plank shoulder tap', M='sides of the waist (obliques), deep core and shoulder stabilizers', cam='low',
   P=["high plank, arms straight, hands under the shoulders, feet wider than hips, body in one straight line",
      "high plank balancing on the left hand while the right hand taps the left shoulder, hips level and square to the floor",
      "high plank balancing on the right hand while the left hand taps the right shoulder, hips level and square to the floor"],
   map=[[0,0],[1,0],[2,0]]),
 'crunch': dict(L='v2', V='side', ex='crunch', M='upper abdominals (rectus abdominis)', cam='low',
   P=["lying on his back, knees bent, feet flat, fingertips lightly behind his ears, elbows out",
      "head, shoulders and upper back curled up off the floor, lower back stays on the floor, fingertips behind ears, elbows out"],
   map=[[0,0],[1,0]]),
 'dead-bug': dict(L='v3', V='side', ex='dead bug', M='deep core (transverse abdominis) and abdominals', cam='low',
   P=["lying on his back, arms pointing straight up toward the ceiling, hips and knees bent 90 degrees with shins parallel to the floor, lower back pressed to the floor",
      "on his back, right arm lowered straight back overhead just above the floor while the left leg extends straight out just above the floor, other arm and leg stay in place",
      "on his back, left arm lowered straight back overhead just above the floor while the right leg extends straight out just above the floor, other arm and leg stay in place"],
   map=[[0,0],[1,0],[2,0]]),
 'bird-dog': dict(L='v3', V='side', ex='bird dog', M='lower back muscles (erector spinae), buttocks (glutes) and abdominals', cam='low',
   P=["on hands and knees, hands directly under the shoulders, knees directly under the hips with thighs vertical, back flat like a table, head neutral",
      "same position with the left arm extended straight forward at shoulder height and the right leg extended straight back at hip height, both parallel to the floor, back flat",
      "same position with the right arm extended straight forward at shoulder height and the left leg extended straight back at hip height, both parallel to the floor, back flat"],
   map=[[0,0],[1,0],[2,0]]),
 'leg-raise': dict(L='v2', V='side', ex='lying leg raise', M='lower abdominals and front of the hips (hip flexors)', cam='low',
   P=["lying on his back, legs straight and together held just above the floor, hands flat under his hips",
      "lying on his back, both straight legs raised up to vertical, pointing at the ceiling, hands flat under his hips, lower back on the floor"],
   map=[[0,0],[1,0]]),
 'bicycle': dict(L='v2', V='side', ex='bicycle crunch', M='abdominals and sides of the waist (obliques)', cam='low',
   P=["on his back with shoulders curled up, right elbow rotating toward the left knee which is pulled in, right leg extended straight just above the floor, hands behind head",
      "on his back with shoulders curled up, left elbow rotating toward the right knee which is pulled in, left leg extended straight just above the floor, hands behind head"],
   map=[[0,0],[0,0],[1,0]]),
 'hollow-hold': dict(L='one', V='side', ex='hollow body hold', M='abdominals (rectus abdominis and transverse abdominis)', cam='low',
   P=["lying on his back in a shallow banana shape: arms extended overhead, shoulders and straight legs lifted off the floor, lower back pressed into the floor"],
   map=[[0,0],[0,0]]),
 'step-jack': dict(L='h2', V='front', ex='step jack (low-impact jumping jack)', M='calves, shoulders and the whole body', cam='waist',
   P=["standing tall, feet together, arms at his sides",
      "right foot stepped out wide to the side while both arms are raised overhead in a V, left foot in place"],
   map=[[0,0],[1,0],[1,1]]),
 'jumping-jack': dict(L='h2', V='front', ex='jumping jack', M='calves, shoulders and the whole body', cam='waist',
   P=["standing tall, feet together, arms at his sides",
      "in mid-jump with feet wide apart and both arms raised overhead, hands nearly touching"],
   map=[[0,0],[1,0]]),
 'high-knees': dict(L='h2', V='side', ex='high knees running in place', M='front of the hips (hip flexors) and calves', cam='waist',
   P=["running in place on the ball of his left foot, right knee driven up to hip height, left arm forward and right arm back, elbows bent",
      "running in place on the ball of his right foot, left knee driven up to hip height, right arm forward and left arm back, elbows bent"],
   map=[[0,0],[0,0],[1,0]]),
 'mountain-climber': dict(L='v2', V='side', ex='mountain climber', M='core, front of the hips (hip flexors) and shoulders', cam='low',
   P=["high plank with arms straight, right knee driven forward toward the chest, left leg straight back on the toes, hips level",
      "high plank with arms straight, left knee driven forward toward the chest, right leg straight back on the toes, hips level"],
   map=[[0,0],[0,0],[1,0]]),
 'step-burpee': dict(L='g4', V='side', ex='step-back burpee (no jump)', M='the whole body: legs, chest, shoulders and core', cam='low',
   P=["standing tall, arms at his sides",
      "squatted down with both palms flat on the floor in front of his feet",
      "hands on the floor with the right leg stepped back straight, left knee still bent",
      "high plank with both legs stepped back, arms straight, body in one straight line"],
   map=[[0,0],[1,0],[2,0],[3,0]]),
 'burpee': dict(L='g4', V='side', ex='burpee', M='the whole body: legs, chest, shoulders and core', cam='low',
   P=["standing tall, arms at his sides",
      "squatted down with both palms flat on the floor in front of his feet",
      "high plank after jumping both feet back, arms straight, body in one straight line",
      "jumping straight up in mid-air with both arms reaching overhead, feet off the floor"],
   map=[[0,0],[1,0],[2,0],[3,0]]),
 'skater': dict(L='h2', V='front', ex='skater hop', M='side of the hips (gluteus medius), front of the thighs (quadriceps)', cam='waist',
   P=["landed on his right leg in a quarter squat after a sideways hop, left leg swept behind the right leg, torso leaning slightly forward, left arm swung across the body, right arm back",
      "standing balanced on both feet in a slight squat, arms relaxed, ready to hop sideways"],
   map=[[1,0],[0,0],[0,1]]),
 'shadow-box': dict(L='h3', V='side', ex='shadow boxing', M='shoulders and core', cam='waist',
   P=["boxing guard stance, left foot forward, knees soft, both fists up by the chin, elbows in",
      "throwing a straight left jab: left arm fully extended forward at shoulder height, right fist stays by the chin",
      "throwing a straight right cross: right arm fully extended forward at shoulder height with the hips rotated, left fist back by the chin"],
   map=[[0,0],[1,0],[2,0]]),
 'ham-stretch': dict(L='one', V='side', ex='standing hamstring stretch', M='hamstrings and calves', cam='waist',
   P=["standing with his hips high (NOT squatting): the left leg supports his weight with the knee only slightly bent, the right leg is extended straight forward a short step ahead with only the right heel touching the floor and the toes pointing up, he hinges forward from the hips with a long flat back, both hands resting on the left thigh"],
   map=[[0,0],[0,0]]),
 'quad-stretch': dict(L='one', V='side', ex='standing quadriceps stretch', M='front of the thighs (quadriceps) and front of the hip', cam='waist',
   P=["standing tall on his left leg, holding his right ankle behind him with the right hand, right heel pulled toward the buttocks, knees close together, left arm out for balance"],
   map=[[0,0],[0,0]]),
 'calf-stretch': dict(L='one', V='side', ex='wall calf stretch', prop='a plain light gray wall in front of him', M='calves (gastrocnemius and soleus)', cam='waist',
   P=["both hands on the wall at chest height, left foot forward with the knee bent, right leg straight back with the right heel pressed flat to the floor, body leaning toward the wall"],
   map=[[0,0],[0,0]]),
 'child-pose': dict(L='one', V='side', ex="child's pose stretch", M='back, lower back, shoulders and hips', cam='low',
   P=["kneeling and sitting back on his heels, torso folded forward over the thighs, forehead resting on the floor, arms extended forward on the floor"],
   map=[[0,0],[0,0]]),
 'cobra': dict(L='one', V='side', ex='cobra stretch', M='abdominals, chest and front of the hips', cam='low',
   P=["lying face down, hands under the shoulders, chest pushed up off the floor with arms nearly straight, hips and legs on the floor, shoulders down away from the ears"],
   map=[[0,0],[0,0],[0,0]]),
 'figure-four': dict(L='one', V='side', ex='supine figure-four stretch', M='deep hip muscles (piriformis) and buttocks (glutes)', cam='low',
   P=["lying on his back, right ankle crossed over the left knee, both hands pulling the left thigh toward his chest, head on the floor"],
   map=[[0,0],[0,0]]),
 'knees-chest': dict(L='one', V='side', ex='knees to chest stretch', M='lower back and buttocks', cam='low',
   P=["lying on his back hugging both knees to his chest with his arms, head on the floor, relaxed"],
   map=[[0,0],[0,0]]),
 'shoulder-cross': dict(L='one', V='front', ex='cross-body shoulder stretch', M='rear shoulder (posterior deltoid) and upper back', cam='waist',
   P=["standing tall, right arm straight across the chest at shoulder height, left forearm pressing the right arm close to the chest"],
   map=[[0,0],[0,0]]),
}
# squat은 시험 이미지(test/t_squat.png) 사용
S['squat'] = dict(L='h2', V='side', ex='bodyweight squat', M='front of the thighs (quadriceps) and buttocks (gluteus maximus)', cam='hip', P=["standing tall", "bottom of the squat"], map=[[0,0],[1,0]], done='test/t_squat.png')

# ── 2차 수정(12/22): 하체 동작은 짧은 반바지로 허벅지가 보이게, 붉은 표시 위치를 못 박음 / 앱 설명(st)과 자세 맞춤 ──
LEGS_NO = "knees, shins, calves and abdomen"
QG = "front of the thighs (quadriceps, between hip and knee) and the buttocks (gluteus maximus, glowing red through the shorts)"
S['squat'] = dict(L='h2', V='side', ex='bodyweight squat', short=True, M=QG, no=LEGS_NO, cam='hip',
   P=["standing tall, feet shoulder-width apart with toes turned slightly out, arms relaxed at his sides",
      "bottom of the squat: hips pushed back and down until the thighs are parallel to the floor, knees tracking over the toes, chest up, back straight, heels flat, arms extended straight forward at shoulder height"],
   map=[[0,0],[1,0]])
for k in ['reverse-lunge', 'split-squat', 'bulgarian', 'chair-squat', 'wall-sit']:
    S[k].update(short=True, M=QG, no=LEGS_NO)
S['jump-squat'].update(short=True, M=QG.replace(" and the buttocks", ", the buttocks") + " and the calves", no="knees, shins and abdomen")
S['sumo-squat'].update(short=True, M="inner thighs (adductors), front of the thighs (quadriceps) and the buttocks (glowing red through the shorts)", no=LEGS_NO)
S['side-lunge'].update(short=True, M="inner thighs (adductors) and front of the thighs of the bent leg, and the buttocks (glowing red through the shorts)", no=LEGS_NO)
S['glute-bridge'].update(short=True, M="buttocks (gluteus maximus, glowing red through the shorts) and the back of the thighs (hamstrings)", no="abdomen, chest, knees and shins",
   P=["lying on his back with his hips resting ON the floor, knees bent, feet flat on the floor hip-width apart close to the buttocks, arms along his sides, palms down",
      "pushing through the heels with hips lifted high so shoulders, hips and knees form one straight line, feet flat, arms along his sides pressing the floor"])
S['good-morning'].update(short=True, M="back of the thighs (hamstrings), buttocks (glowing red through the shorts) and lower back muscles", no="abdomen, chest, knees and shins",
   P=["standing tall, feet hip-width apart, both hands crossed flat on his chest, knees soft",
      "hinged forward at the hips with a long flat back, torso nearly parallel to the floor, hips pushed back, knees slightly bent, hands crossed on his chest"])
S['ham-stretch'].update(short=True, M="back of the thighs (hamstrings) and calves", no="abdomen, chest and front of the thighs",
   P=["standing forward fold seen from the side: both feet side by side hip-width apart flat on the floor (exactly two legs), knees slightly bent, hips pushed back, upper body folded forward and down over the legs with a long back, both hands reaching down to the shins"])
S['quad-stretch'].update(short=True, prop='a plain light gray wall in front of him', M="front of the thigh (quadriceps) of the bent leg and the front of the hip", no="abdomen, chest, calves and the standing leg",
   P=["standing tall on his left leg with his left hand resting on the wall for balance, his right hand holding his right ankle behind him so the right heel is pulled up to the buttocks, right knee bent and pointing straight DOWN to the floor next to the left knee, hips pushed slightly forward"])
S['knee-plank'].update(P=["forearm plank on the knees, exactly two legs: both forearms on the floor with elbows directly under the shoulders, both knees resting on the floor behind him, both lower legs raised with ankles crossed, body in one straight line from head to knees"])
S['knees-chest'].update(P=["lying on his back with his head on the floor, BOTH knees pulled in to his chest at the same time and both feet off the floor, both arms wrapped around both shins hugging them"])
S['chair-dip'].update(P=["sitting position IN FRONT of the chair, not on it: both hands on the front edge of the chair seat behind him with fingers pointing forward, arms straight, hips just in front of the seat and off the chair, knees bent 90 degrees with feet flat on the floor",
      "same position with elbows bent about 90 degrees pointing straight back, hips lowered toward the floor in front of the chair, knees bent 90 degrees, feet flat, chest up"])
S['wall-pushup'].update(P=["standing about one and a half steps away from the wall, both palms flat on the wall at shoulder height slightly wider than the shoulders, arms straight, body leaning in one straight line from head to heels",
      "the hands stay at exactly the same place on the wall at shoulder height, elbows bent so the chest comes close to the wall, body still in one straight line, feet in the same place"])
S['bicycle'].update(P=["lying on his back with fingertips beside his ears, shoulders and both feet lifted off the floor, LEFT knee pulled in toward the chest while the torso twists so the RIGHT elbow moves toward the left knee, right leg extended straight just above the floor",
      "lying on his back with fingertips beside his ears, shoulders and both feet lifted off the floor, RIGHT knee pulled in toward the chest while the torso twists so the LEFT elbow moves toward the right knee, left leg extended straight just above the floor"])
S['dead-bug'].update(P=["START position: lying on his back, BOTH arms pointing straight up at the ceiling, BOTH hips and knees bent 90 degrees with shins parallel to the floor (tabletop), lower back pressed to the floor",
      "the arm nearest the camera is lowered straight back overhead to just above the floor while the leg farthest from the camera extends straight out just above the floor; the other arm still points up and the other knee stays bent at 90 degrees",
      "the arm farthest from the camera is lowered straight back overhead to just above the floor while the leg nearest the camera extends straight out just above the floor; the other arm still points up and the other knee stays bent at 90 degrees"])
S['crunch'].update(P=["lying on his back, knees bent, feet flat, fingertips lightly beside his ears, elbows out, face pointing up at the ceiling",
      "same position with the head, shoulders and upper back curled straight up and forward off the floor toward the knees, no twisting, lower back stays on the floor, fingertips beside the ears"])
# 두 번 다시 만들어도 두 칸이 거의 같아 정지 사진 한 장으로
S['bicycle'].update(map=[[0,0],[0,0],[0,0]])
S['knee-plank'].update(P=["a beginner plank on the KNEES: he is kneeling, both knees and both shins resting flat on the floor with the tops of the feet on the floor, both forearms on the floor with elbows directly under the shoulders, hips lowered so the body forms one straight line from the head to the knees; the legs are bent at the knees, NOT straight, and he is NOT on his toes"])
S['side-plank'].update(P=["side plank on his right FOREARM with the body facing the camera: right elbow directly under the right shoulder and the forearm flat on the floor, legs straight and feet stacked, hips lifted so the body is one straight line from head to feet, left hand resting on the left hip"])

CAM = {'waist': "camera at waist height", 'hip': "camera at hip height", 'knee': "camera at knee height", 'low': "camera low near floor level"}

def prompt(i, d):
    asp, n, lay = LAYOUT[d['L']]
    pos = POSN[d['L']]
    each = "the frame" if n == 1 else "each panel"
    parts = []
    if n == 1:
        parts.append(f"{lay} of one man doing the {d['ex']} exercise, {VIEW[d['V']]}, {CAM[d['cam']]}. ")
    else:
        parts.append(f"{lay}, showing the phases of one {d['ex']} exercise performed by the same man, {VIEW[d['V']]}, {CAM[d['cam']]}. ")
    parts.append(MAN.replace("plain matte black athletic shorts", SHORT) if d.get('short') else MAN)
    if d.get('prop'): parts.append(f"Prop: {d['prop']}. ")
    if n == 1:
        parts.append(f"Pose: {d['P'][0]}. ")
    else:
        for k, p in enumerate(d['P']):
            parts.append(f"{pos[k]}: {p}. ")
        parts.append(SAME)
    parts.append(STYLE.format(each=each))
    parts.append(HL(d['M'], d.get('no')))
    return ''.join(parts)

if __name__ == '__main__':
    import json
    print(len(S))
    for k, d in S.items():
        print(k, LAYOUT[d['L']][0], len(prompt(k, d)))
