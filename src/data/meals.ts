import type { Meal, Slot } from '../lib/types';

/** slot|name|kcal|protein|carbs|fat|diet (o omnivore, p pescatarian, v vegetarian, vg vegan)|flags (k keto, l low carb)|allergens|ingredients */
const RAW = `b|Overnight oats with berries and Greek yoghurt|420|25|60|9|v||gd|Rolled oats 60 g;Greek yoghurt 150 g;Mixed berries 80 g;Chia seeds 1 tbsp;Honey 1 tsp
b|Tofu scramble on wholegrain toast|430|26|38|18|vg||sg|Firm tofu 150 g;Wholegrain bread 2 slices;Spinach 1 handful;Cherry tomatoes 6;Turmeric 1 pinch
b|Veggie omelette with feta|380|27|8|26|v|kl|ed|Eggs 3;Feta 30 g;Red pepper 1/2;Spinach 1 handful;Olive oil 1 tsp
b|Smoked salmon and scrambled eggs on rye|480|34|30|24|p||feg|Smoked salmon 60 g;Eggs 2;Rye bread 1 slice;Chives
b|Peanut butter and banana porridge|470|18|62|17|vg||gPs|Rolled oats 60 g;Soy milk 250 ml;Banana 1;Peanut butter 1 tbsp
b|Greek yoghurt protein bowl|390|32|40|10|v||dng|Greek yoghurt 250 g;Granola 30 g;Mixed berries 80 g;Flaked almonds 10 g
b|Bacon, eggs and avocado|520|30|6|42|o|kl|e|Back bacon 3 rashers;Eggs 2;Avocado 1/2;Spinach 1 handful
b|Chia pudding with coconut yoghurt|420|14|12|34|vg|kl|n|Chia seeds 40 g;Unsweetened almond milk 250 ml;Coconut yoghurt 80 g;Almonds 15 g;Raspberries 40 g
b|Turkey sausage and egg breakfast wrap|450|33|35|18|o||ge|Wholemeal wrap 1;Turkey sausages 2;Egg 1;Tomato salsa 2 tbsp
b|Cottage cheese and smoked salmon plate|340|33|8|18|p|kl|df|Cottage cheese 150 g;Smoked salmon 50 g;Cucumber 1/3;Olive oil 1 tsp
b|Berry protein smoothie|360|28|46|7|vg||g|Pea protein powder 30 g;Frozen berries 120 g;Banana 1/2;Oat drink 250 ml;Ground flaxseed 1 tbsp
l|Chicken, quinoa and roasted veg bowl|560|45|55|16|o|||Chicken breast 140 g;Quinoa 70 g (dry);Roasted vegetables 200 g;Olive oil 1 tsp;Lemon 1/2
l|Chickpea and spinach curry with brown rice|560|20|85|14|vg|||Chickpeas 1 tin;Spinach 2 handfuls;Chopped tomatoes 1/2 tin;Brown rice 60 g (dry);Curry paste 1 tbsp
l|Tuna niçoise salad|480|38|25|24|p|l|fe|Tuna 1 tin;Eggs 2;New potatoes 120 g;Green beans 80 g;Black olives 6;Olive oil 1 tbsp
l|Halloumi and lentil salad|540|30|40|28|v||d|Halloumi 80 g;Cooked Puy lentils 150 g;Rocket 1 handful;Roasted peppers 80 g;Balsamic vinegar 1 tbsp
l|Turkey and hummus wholemeal wrap|500|38|48|16|o||gz|Wholemeal wrap 1;Turkey breast slices 100 g;Hummus 40 g;Mixed salad 1 handful
l|Chicken Caesar lettuce cups|520|42|8|34|o|kl|def|Chicken thigh 150 g;Romaine lettuce 1 head;Parmesan 20 g;Caesar dressing 1 tbsp
l|Salmon poke bowl|580|36|62|20|p||fsz|Salmon fillet 120 g;Sushi rice 70 g (dry);Edamame 60 g;Cucumber 1/3;Soy sauce 1 tbsp;Sesame seeds 1 tsp
l|Tofu and peanut noodle stir-fry|590|28|70|22|vg||sPg|Firm tofu 150 g;Rice noodles 70 g (dry);Peanut butter 1 tbsp;Stir-fry vegetables 200 g;Soy sauce 1 tbsp
l|Black bean and sweet potato burrito bowl|560|22|88|13|vg|||Black beans 1/2 tin;Sweet potato 200 g;Brown rice 50 g (dry);Tomato salsa 3 tbsp;Avocado 1/4
l|Prawn and avocado salad|430|32|12|28|p|kl|c|King prawns 150 g;Avocado 1/2;Mixed leaves 2 handfuls;Cherry tomatoes 6;Olive oil 1 tsp
l|Egg and avocado salad with seeds|470|22|10|38|v|kl|e|Eggs 3;Avocado 1/2;Mixed leaves 2 handfuls;Pumpkin seeds 15 g;Olive oil 1 tsp
l|Tempeh and roasted veg traybake|520|30|22|32|vg|l|s|Tempeh 150 g;Courgette 1;Red pepper 1;Broccoli 100 g;Olive oil 1 tbsp
l|Red lentil soup with a wholemeal roll|470|24|72|8|vg||g|Red lentils 70 g (dry);Carrot 1;Onion 1;Vegetable stock 500 ml;Wholemeal roll 1
d|Baked salmon, sweet potato and greens|600|40|50|24|p||f|Salmon fillet 140 g;Sweet potato 220 g;Broccoli 100 g;Green beans 80 g;Olive oil 1 tsp
d|Turkey chilli with rice|620|45|70|14|o|||Lean turkey mince 150 g;Kidney beans 1/2 tin;Chopped tomatoes 1/2 tin;Basmati rice 60 g (dry);Chilli spices 1 tsp
d|Lentil bolognese with wholewheat pasta|610|30|95|10|vg||g|Cooked green lentils 200 g;Wholewheat pasta 80 g (dry);Tomato passata 200 g;Carrot 1;Onion 1
d|Steak with roasted veg and garlic mushrooms|620|45|14|42|o|kl|d|Sirloin steak 180 g;Mushrooms 150 g;Asparagus 100 g;Butter 10 g
d|Chicken fajitas|600|45|55|20|o||gd|Chicken breast 150 g;Peppers and onion 200 g;Tortilla wraps 2;Greek yoghurt 2 tbsp;Tomato salsa 2 tbsp
d|Paneer tikka with cauliflower rice|560|32|18|40|v|kl|d|Paneer 150 g;Natural yoghurt 50 g;Tikka spices 1 tbsp;Cauliflower rice 200 g;Spinach 1 handful
d|Lemon cod with new potatoes and peas|520|40|55|12|p||f|Cod fillet 160 g;New potatoes 200 g;Peas 80 g;Lemon 1/2;Olive oil 1 tsp
d|Tofu Thai green curry with rice|620|26|75|24|vg||s|Firm tofu 150 g;Light coconut milk 150 ml;Mixed vegetables 200 g;Green curry paste 1 tbsp;Jasmine rice 60 g (dry)
d|Creamy garlic chicken thighs and spinach|640|44|8|48|o|kl|d|Chicken thighs 200 g;Spinach 2 handfuls;Double cream 40 ml;Parmesan 15 g;Garlic 2 cloves
d|Bean and veg cottage pie with sweet potato mash|560|24|80|14|vg|||Mixed beans 1 tin;Sweet potato 250 g;Carrots and peas 150 g;Vegetable gravy 150 ml
d|Pesto prawns with courgetti|480|34|12|32|p|kl|cdn|King prawns 180 g;Courgettes 2;Green pesto 2 tbsp;Cherry tomatoes 6
d|Halloumi veg skewers with couscous|600|28|60|28|v||dg|Halloumi 100 g;Peppers, onion and courgette 200 g;Couscous 60 g (dry);Lemon 1/2
d|Tempeh, broccoli and cashew stir-fry|540|32|20|36|vg|kl|sn|Tempeh 150 g;Broccoli 150 g;Cashews 20 g;Tamari 1 tbsp;Ginger and garlic
d|Pork loin with roasted carrots and apple slaw|580|42|40|26|o||d|Pork loin steak 160 g;Carrots 150 g;Apple 1;White cabbage 100 g;Natural yoghurt 2 tbsp
s|Apple with peanut butter|250|7|28|13|vg||P|Apple 1;Peanut butter 1 tbsp
s|Greek yoghurt with honey|200|18|22|4|v||d|Greek yoghurt 170 g;Honey 1 tsp
s|Hummus and veg sticks|220|8|20|12|vg||z|Hummus 50 g;Carrot and cucumber sticks 150 g
s|Handful of almonds|200|7|6|17|vg|kl|n|Almonds 30 g
s|Two boiled eggs|150|13|1|10|v|kl|e|Eggs 2
s|Protein shake and a banana|260|26|32|3|v||d|Whey protein 30 g;Milk or water 250 ml;Banana 1
s|Roasted chickpeas|200|10|28|5|vg|||Chickpeas 1/2 tin;Smoked paprika 1 tsp
s|Cheddar and cucumber|200|12|3|16|v|kl|d|Cheddar 40 g;Cucumber 1/3
s|Edamame with sea salt|190|17|12|8|vg|l|s|Edamame 120 g
s|Tuna on rice cakes|210|24|22|3|p||f|Tuna 1/2 tin;Rice cakes 3
s|Olives and salami|220|10|2|19|o|kl||Olives 10;Salami 30 g
s|Dark chocolate and berries|180|3|18|11|vg||s|Dark chocolate (70%) 20 g;Berries 80 g`;

export const MEALS: Meal[] = RAW.split('\n').map((r, i) => {
  const [slot, name, k, p, c, f, diet, fl, al, ing] = r.split('|');
  return { id: 'm' + i, slot: slot as Slot, name, kcal: +k, p: +p, c: +c, f: +f, diet, fl, al, ing: ing.split(';') };
});

export const SLOT_NAMES: Record<Slot, string> = { b: 'Breakfast', l: 'Lunch', d: 'Dinner', s: 'Snack' };
export const SHARE: Record<Slot, number> = { b: 0.25, l: 0.3, d: 0.3, s: 0.15 };
export const DIET_OK: Record<string, string[]> = { omni: ['o', 'p', 'v', 'vg'], pesc: ['p', 'v', 'vg'], veg: ['v', 'vg'], vegan: ['vg'], keto: ['o', 'p', 'v', 'vg'], lowcarb: ['o', 'p', 'v', 'vg'] };
