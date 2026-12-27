/* English / Gujarati. The game's own text stays in English in the code; this file
   swaps it on screen, so new game text keeps working (in English) until it is added here.
   {n}-style parts are patterns. Place names on the gate messages stay in English.
   A native speaker should check every line, the terms most of all. */
(function(){
'use strict';
var KEY='booz-lang-v1',lang='en';
try{lang=localStorage.getItem(KEY)==='gu'?'gu':'en';}catch(e){}
var D={
/* menu */
'CHOOSE YOUR RIDE':'તમારી રાઇડ પસંદ કરો','AERIAL VIEW':'ઉપરથી દૃશ્ય','Drag up for the menu':'મેનુ માટે ઉપર ખેંચો','MORE':'વધુ','Drag down · back to aerial view':'ઉપરના દૃશ્ય માટે નીચે ખેંચો','Drag down for the aerial view':'ઉપરનું દૃશ્ય જોવા નીચે ખેંચો','Drag menu up for more · down for the view':'વધુ માટે ઉપર, દૃશ્ય માટે નીચે ખેંચો',
'RIDE ▸':'રાઇડ શરૂ કરો ▸','Passport':'પાસપોર્ટ','Ghost':'ઘોસ્ટ','Coupons':'કૂપન','Race':'રેસ','Ghost code':'ઘોસ્ટ કોડ','LOCKED':'લૉક છે',
'SABARMATI':'સાબરમતી','RIVERFRONT':'રિવરફ્રન્ટ','KANKARIA':'કાંકરિયા','LAKE LOOP':'તળાવ ફેરો','NAGOA':'નાગોઆ','BEACH · DIU':'બીચ · દીવ','EXPO':'એક્સ્પો','GANDHINAGAR':'ગાંધીનગર','PARUL':'પારુલ','UNIVERSITY':'યુનિવર્સિટી','NADABET':'નડાબેટ','SALT DESERT':'સફેદ રણ','DEVKA':'દેવકા','BEACH':'બીચ','ATAL':'અટલ','SAROVAR':'સરોવર','UNITY':'યુનિટી','STATUE':'સ્ટેચ્યુ',
'ECO':'ઇકો','NORMAL':'નોર્મલ','SPORT':'સ્પોર્ટ',
'Golden scooter · ':'ગોલ્ડન સ્કૂટર · ','lucky draw':'લકી ડ્રો','+500 points':'+500 પોઇન્ટ','+500 POINTS':'+500 પોઇન્ટ',
/* mission briefing */
'YOUR MISSION':'તમારું મિશન','← Change ride':'← રાઇડ બદલો','Finish all 3 objectives to unlock new spots':'નવી જગ્યાઓ ખોલવા ત્રણેય લક્ષ્ય પૂરાં કરો',
'All spots unlocked · finish all 3 for the next round':'બધી જગ્યાઓ ખુલ્લી છે · આગલા રાઉન્ડ માટે ત્રણેય પૂરાં કરો','All spots unlocked — finish all 3 for the next round':'બધી જગ્યાઓ ખુલ્લી છે · આગલા રાઉન્ડ માટે ત્રણેય પૂરાં કરો',
'Finish all 3 → unlock ':'ત્રણેય પૂરાં કરો → ખૂલશે ','Expo + Parul':'એક્સ્પો + પારુલ','Nadabet + Devka':'નડાબેટ + દેવકા','Atal Sarovar':'અટલ સરોવર',
/* riding */
'BELL':'બેલ','BRAKE':'બ્રેક','SCORE':'સ્કોર','COMBO':'કોમ્બો','DRAG TO STEER':'વાળવા માટે ખેંચો','◂ \u00a0DRAG TO STEER\u00a0 ▸':'◂ \u00a0વાળવા માટે ખેંચો\u00a0 ▸','◎ RECENTER TILT':'◎ ટિલ્ટ સરખું કરો',
'WATCH FOR PEOPLE':'લોકોનું ધ્યાન રાખો','HITTING ONE ENDS THE RIDE':'અથડાશો તો રાઇડ પૂરી','RIDE OVER':'રાઇડ પૂરી','YOU HIT A PERSON':'તમે કોઈને અથડાયા','CLEAN RIDING':'સરસ રાઇડિંગ','CLEAN OVERTAKE':'સરસ ઓવરટેક',
'GOLDEN SCOOTER!':'ગોલ્ડન સ્કૂટર!','FINISH THE MISSION FOR THE LUCKY DRAW':'લકી ડ્રો માટે મિશન પૂરું કરો','GOLDEN SCOOTER FOUND':'ગોલ્ડન સ્કૂટર મળ્યું','FIRST PERSON':'ફર્સ્ટ પર્સન','HANDLEBAR VIEW':'હેન્ડલ પરથી દૃશ્ય','CHASE CAM':'પાછળનો કૅમેરા',
'CONE HIT · SLOWED DOWN':'કોનને અથડાયા · ઝડપ ઘટી','DRAG STEERING':'ખેંચીને વાળો','TILT UNAVAILABLE HERE':'અહીં ટિલ્ટ નથી','TILT RECENTERED':'ટિલ્ટ સરખું થયું','HOLD IT HOW YOU RIDE':'રાઇડની જેમ ફોન પકડો','NOT LOADED':'લોડ થયું નહીં','CHECK YOUR CONNECTION':'ઇન્ટરનેટ તપાસો',
'CODE NOT VALID':'કોડ માન્ય નથી','PASTE THE FULL BOOZ1 CODE':'આખો BOOZ1 કોડ પેસ્ટ કરો','GHOST LOADED':'ઘોસ્ટ તૈયાર','Objective done ':'લક્ષ્ય પૂરું ','Unlocked ':'ખૂલ્યું ','New rank: ':'નવો રેન્ક: ',
'Learner':'શીખાઉ','City Rider':'સિટી રાઇડર','Smooth Rider':'સ્મૂધ રાઇડર','Street Star':'સ્ટ્રીટ સ્ટાર','Booz Legend':'બૂઝ લેજન્ડ',
/* Resort Escape and Night Glow */
'RESORT':'રિસોર્ટ','STUNT ROUND':'સ્ટંટ રાઉન્ડ','Resort Escape':'રિસોર્ટ એસ્કેપ','Stunt round · flyover, forks, ramps':'સ્ટંટ રાઉન્ડ · ફ્લાયઓવર, રસ્તા, રેમ્પ','PICK A ROUTE':'રસ્તો પસંદ કરો','LEFT: POOL BRIDGE · RIGHT: JUMP GARDEN':'ડાબે: પૂલ બ્રિજ · જમણે: જમ્પ ગાર્ડન','LEFT: SKYWAY · MIDDLE: STUNTS · RIGHT: PALM WALK':'ડાબે: સ્કાયવે · વચ્ચે: સ્ટંટ · જમણે: પામ વૉક',
'IN THE AIR':'હવામાં!','STEER = 360 SPIN · BRAKE = BACKFLIP':'વાળો = 360 સ્પિન · બ્રેક = બેકફ્લિપ','ROUGH LANDING · FINISH THE TRICK':'લેન્ડિંગ બગડ્યું · ટ્રિક પૂરી કરો','RAIL HIT · SLOWED DOWN':'રેલિંગને અથડાયા · ઝડપ ઘટી',
'POOL BRIDGE':'પૂલ બ્રિજ','JUMP GARDEN':'જમ્પ ગાર્ડન','SKYWAY':'સ્કાયવે','STUNT LINE':'સ્ટંટ લાઇન','PALM WALK':'પામ વૉક','BACKFLIP':'બેકફ્લિપ','360 SPIN':'360 સ્પિન','BIG AIR':'મોટો જમ્પ',
'Jumps · tricks landed':'જમ્પ · પૂરી ટ્રિક','Clean ride':'અથડામણ વગરની રાઇડ','YES':'હા','NO':'ના','Resort Escape unlocked.':'રિસોર્ટ એસ્કેપ ખૂલ્યું.','Eight clean rides — the stunt round is open.':'અથડામણ વગરની આઠ રાઇડ. સ્ટંટ રાઉન્ડ ખુલ્લો છે.','Passport complete.':'પાસપોર્ટ પૂરો.','Night Glow is yours.':'નાઇટ ગ્લો તમારું છે.',
'Ride all 8 places without a hit':'8 જગ્યાએ અથડાયા વગર રાઇડ કરો','Collect all 9 stamps to unlock':'બધા 9 સ્ટેમ્પ મેળવો અને ખોલો',
'. Eight open with mission rounds. The ninth, Resort Escape, opens after a clean ride in each of them.':'. આઠ જગ્યા મિશન રાઉન્ડથી ખૂલે છે. નવમી, રિસોર્ટ એસ્કેપ, એ દરેકમાં અથડામણ વગરની રાઇડ પછી ખૂલે છે.',
'NIGHT GLOW':'નાઇટ ગ્લો','Night Glow':'નાઇટ ગ્લો','Night Glow · On':'નાઇટ ગ્લો · ચાલુ','Night Glow · Off':'નાઇટ ગ્લો · બંધ','NEON · HEADLIGHT · BURNING TYRES':'નિયોન · હેડલાઇટ · સળગતાં ટાયર','Night Glow unlocked.':'નાઇટ ગ્લો ખૂલ્યું.','Turn it on in the pause menu or the Passport.':'થોભાવો મેનુ કે પાસપોર્ટમાંથી ચાલુ કરો.',
/* pause */
'Paused':'થોભાવ્યું','RESUME ▸':'ચાલુ રાખો ▸','Exit':'બહાર નીકળો','Camera · Chase':'કૅમેરા · પાછળ','Camera · FPV':'કૅમેરા · ફર્સ્ટ પર્સન','Tilt · Off':'ટિલ્ટ · બંધ','Tilt · On':'ટિલ્ટ · ચાલુ','Sound · On':'અવાજ · ચાલુ','Sound · Off':'અવાજ · બંધ','Low':'ઓછું','Normal':'સામાન્ય','High':'વધુ',
'People end the ride':'કોઈને અથડાશો તો રાઇડ પૂરી',' — sitting, standing, walking or riding. Cones, trees, poles and walls slow you down and cost ':' — બેઠેલા, ઊભેલા, ચાલતા કે રાઇડ કરતા. કોન, ઝાડ, થાંભલા અને દીવાલ ઝડપ ઘટાડે છે અને કપાય છે ',' — sitting, standing, walking or riding. Cones, trees, poles and walls only slow you down and cost ':' — બેઠેલા, ઊભેલા, ચાલતા કે રાઇડ કરતા. કોન, ઝાડ, થાંભલા અને દીવાલ ફક્ત ઝડપ ઘટાડે છે અને કપાય છે ',
'150 pts':'150 પોઇન્ટ',' — ring the bell and give everyone room.':' — બેલ વગાડો અને બધાને જગ્યા આપો.',
/* results */
'Ride over.':'રાઇડ પૂરી.','RIDE AGAIN ▸':'ફરી રાઇડ કરો ▸','Story poster':'સ્ટોરી પોસ્ટર','Challenge a friend':'મિત્રને પડકાર આપો','Main Menu':'મુખ્ય મેનુ','Name for poster':'પોસ્ટર માટે નામ',
'Score':'સ્કોર','Distance':'અંતર','Time':'સમય','Photo rings':'ફોટો રિંગ','Best':'શ્રેષ્ઠ','Object hits':'વસ્તુ સાથે અથડામણ','Clean overtakes':'સરસ ઓવરટેક','Docking precision':'પાર્કિંગ ચોકસાઈ','Golden Scooter':'ગોલ્ડન સ્કૂટર','FOUND · +500':'મળ્યું · +500','Still hiding':'હજી છુપાયેલું','YOU WIN':'તમે જીત્યા',
'You hit a ':'તમે અથડાયા: ','person sitting':'બેઠેલી વ્યક્તિ','person walking':'ચાલતી વ્યક્તિ','person standing':'ઊભેલી વ્યક્તિ',' at the edge. Everyone gets home safe — so the ride ends here.':'. બધા સલામત ઘરે પહોંચે, એટલે રાઇડ અહીં પૂરી.',' on the promenade. Everyone gets home safe — so the ride ends here.':'. બધા સલામત ઘરે પહોંચે, એટલે રાઇડ અહીં પૂરી.',
'Poster saved — 1080×1920, ready for your story.':'પોસ્ટર સેવ થયું, તમારી સ્ટોરી માટે તૈયાર.','Stamp earned':'સ્ટેમ્પ મળ્યો','Finish the ride to earn it':'મેળવવા રાઇડ પૂરી કરો','Coming soon — ride it in real life first':'ટૂંક સમયમાં આવશે','Ahmedabad':'અમદાવાદ',
/* install */
'INSTALL':'ઇન્સ્ટોલ','Install':'ઇન્સ્ટોલ','Install BOOZ Ride':'BOOZ Ride ઇન્સ્ટોલ કરો','Full screen from your Home Screen':'હોમ સ્ક્રીન પરથી ફુલ સ્ક્રીન','Add BOOZ Ride':'BOOZ Ride ઉમેરો','to your Home Screen':'તમારી હોમ સ્ક્રીન પર','Tap ':'દબાવો: ',' — or browser menu ':' — અથવા બ્રાઉઝર મેનુ ','Install app':'Install app','3D could not start':'3D શરૂ થઈ શક્યું નહીં',
/* rewards */
'My coupons':'મારાં કૂપન','Finish all 3 objectives':'ત્રણેય લક્ષ્ય પૂરાં કરો','to win free ride minutes at Booz.':'અને Booz માં મફત રાઇડ મિનિટ જીતો.','You won free minutes!':'તમે મફત મિનિટ જીત્યા!','Mission complete + Golden find!':'મિશન પૂરું + ગોલ્ડન મળ્યું!',
'You found the Golden Scooter, so this coupon enters the lucky draw. Limited number every day.':'તમને ગોલ્ડન સ્કૂટર મળ્યું, એટલે આ કૂપન લકી ડ્રોમાં જશે. દરરોજ મર્યાદિત સંખ્યા.',
'Mobile number':'મોબાઇલ નંબર','Send me Booz offers on this number (optional)':'આ નંબર પર મને Booz ની ઑફર મોકલો (વૈકલ્પિક)','Save my coupon':'મારું કૂપન સેવ કરો','Saving…':'સેવ થાય છે…',
'One coupon per person per day. Your number is used only for this coupon unless you tick the box.':'દરેક વ્યક્તિને દિવસમાં એક કૂપન. તમે બૉક્સ પર ટિક ન કરો તો તમારો નંબર ફક્ત આ કૂપન માટે જ વપરાશે.',
'Valid until':'માન્ય તારીખ:','At:':'સ્થળ:','Show this to Booz staff before you book.':'બુકિંગ કરતાં પહેલાં આ Booz સ્ટાફને બતાવો.','Used':'વપરાઈ ગયું','Expired':'મુદત પૂરી','Cancelled':'રદ થયું','You already have a coupon today. Here it is again.':'આજનું કૂપન તમારી પાસે છે જ. આ રહ્યું.',
'TEST coupon · no real ride':'ટેસ્ટ કૂપન · સાચી રાઇડ નહીં','DEMO coupon · not valid for a real ride yet':'ડેમો કૂપન · હજી સાચી રાઇડ માટે માન્ય નથી','No coupons yet. Finish all 3 mission objectives to win free ride minutes.':'હજી કોઈ કૂપન નથી. મફત રાઇડ મિનિટ જીતવા મિશનનાં ત્રણેય લક્ષ્ય પૂરાં કરો.',
'Coupons are not switched on yet. Your win is saved on this phone.':'કૂપન હજી ચાલુ થયાં નથી. તમારી જીત આ ફોનમાં સેવ છે.','No connection. Your win is saved on this phone, try again.':'ઇન્ટરનેટ નથી. તમારી જીત આ ફોનમાં સેવ છે, ફરી પ્રયાસ કરો.','Something went wrong. Your win is saved on this phone, try again.':'કંઈક ખોટું થયું. તમારી જીત આ ફોનમાં સેવ છે, ફરી પ્રયાસ કરો.','Too many tries. Please wait a little and try again.':'ઘણા પ્રયાસ થયા. થોડી વાર પછી ફરી પ્રયાસ કરો.',
'Enter a 10-digit Indian mobile number.':'10 અંકનો ભારતીય મોબાઇલ નંબર લખો.','This ride could not be checked. Play one more round.':'આ રાઇડ ચકાસી શકાઈ નહીં. એક રાઉન્ડ ફરી રમો.','This number already has a coupon today. Come back tomorrow.':'આ નંબર પર આજે કૂપન મળી ગયું છે. કાલે ફરી આવો.','This phone has reached its coupons for today. Come back tomorrow.':'આ ફોન પર આજનાં કૂપન પૂરાં થયાં. કાલે ફરી આવો.','No offer is running right now. Your win is saved on this phone.':'અત્યારે કોઈ ઑફર ચાલુ નથી. તમારી જીત આ ફોનમાં સેવ છે.',
/* sharing */
'Making your link…':'તમારી લિંક બને છે…','Your friend rides the same place against your ghost.':'તમારો મિત્ર એ જ જગ્યાએ તમારા ઘોસ્ટ સામે રાઇડ કરશે.','Send on WhatsApp':'WhatsApp પર મોકલો','Copy link':'લિંક કૉપિ કરો','Copied':'કૉપિ થઈ','More apps':'બીજી ઍપ','Could not make a race link. You can still share the game.':'રેસ લિંક બની નહીં. તમે ગેમ શેર કરી શકો છો.','challenged you. Score to beat:':'એ તમને પડકાર આપ્યો છે. હરાવવાનો સ્કોર:','This race link has ended. Enjoy the ride!':'આ રેસ લિંક પૂરી થઈ. રાઇડની મજા માણો!',
/* terms */
'Offer terms':'ઑફરની શરતો','Extra minutes coupon':'વધારાની મિનિટનું કૂપન','Book at least the paid minutes on the coupon. The free minutes are added to the same ride.':'કૂપન પર લખેલી ઓછામાં ઓછી મિનિટનું બુકિંગ કરો. મફત મિનિટ એ જ રાઇડમાં ઉમેરાશે.','One coupon per person per day, one per booking.':'દરેક વ્યક્તિને દિવસમાં એક કૂપન, દરેક બુકિંગ પર એક.',
'Golden Scooter coupon':'ગોલ્ડન સ્કૂટર કૂપન','The Golden Scooter appears randomly. Limited number every day.':'ગોલ્ડન સ્કૂટર ગમે ત્યારે દેખાય છે. દરરોજ મર્યાદિત સંખ્યા.','No purchase needed. One per person in 30 days.':'ખરીદી જરૂરી નથી. 30 દિવસમાં વ્યક્તિ દીઠ એક.',
'All coupons':'બધાં કૂપન','Valid until the date shown, at participating Booz locations, if a scooter is available.':'બતાવેલી તારીખ સુધી, ભાગ લેતાં Booz સ્થળોએ, સ્કૂટર ઉપલબ્ધ હોય તો માન્ય.','Cannot be combined with another offer, discount or membership.':'બીજી ઑફર, ડિસ્કાઉન્ટ કે મેમ્બરશિપ સાથે વાપરી શકાશે નહીં.','No cash, refund, exchange or transfer. Unused free minutes expire.':'રોકડ, રિફંડ, બદલી કે ટ્રાન્સફર નહીં. ન વપરાયેલી મફત મિનિટ પૂરી થઈ જશે.','Booz may cancel coupons from cheating or duplicate accounts.':'છેતરપિંડી કે ડુપ્લિકેટ એકાઉન્ટનાં કૂપન Booz રદ કરી શકે છે.',
'Your number':'તમારો નંબર','We keep your mobile number to give you the coupon and stop misuse. Booz sends offers only if you agree.':'કૂપન આપવા અને દુરુપયોગ રોકવા અમે તમારો મોબાઇલ નંબર રાખીએ છીએ. તમે સંમત હો તો જ Booz ઑફર મોકલશે.','To have your number removed, ask at any Booz location.':'તમારો નંબર કઢાવવા કોઈ પણ Booz સ્થળે જણાવો.'
};
var R=[
[/^○ (.+)$/,function(m){return '○ '+T(m[1]);}],[/^✓ (.+)$/,function(m){return '✓ '+T(m[1]);}],
[/^Ring the bell for (\d+) people$/,'$1 લોકો માટે બેલ વગાડો'],[/^Make (\d+) clean overtakes?$/,'$1 સરસ ઓવરટેક કરો'],[/^Ride through (?:all )?(\d+) photo rings$/,'$1 ફોટો રિંગમાંથી પસાર થાઓ'],
[/^ROUND (\d+) · FINISH ALL 3$/,'રાઉન્ડ $1 · ત્રણેય પૂરાં કરો'],[/^ROUND (\d+) COMPLETE$/,'રાઉન્ડ $1 પૂરો'],[/^ROUND (\d+) · OBJECTIVES$/,'રાઉન્ડ $1 · લક્ષ્ય'],[/^Round (\d+) complete$/,'રાઉન્ડ $1 પૂરો'],[/^Round (\d+) missions$/,'રાઉન્ડ $1 મિશન'],
[/^ unlocks after Round (\d+) — finish all 3 objectives$/,' રાઉન્ડ $1 પછી ખૂલશે: ત્રણેય લક્ષ્ય પૂરાં કરો'],[/^Locked — finish Round (\d+) \(all 3 objectives\) to unlock$/,'લૉક છે: રાઉન્ડ $1 પૂરો કરો'],
[/^★ (\d+) · (.+)$/,function(m){return '★ '+m[1]+' · '+T(m[2]);}],[/^ · (\d+) more for (.+)$/,function(m){return ' · '+T(m[2])+' માટે બીજા '+m[1];}],
[/^TOP (\d+) KM\/H$/,'મહત્તમ $1 KM/H'],[/^Time · (.+)$/,'સમય · $1'],[/^COMBO ×(\d+)$/,'કોમ્બો ×$1'],[/^−(\d+) PTS$/,'−$1 પોઇન્ટ'],[/^(.+) HIT · SLOWED DOWN$/,'અથડાયા · ઝડપ ઘટી'],[/^RIDE OVER · (.+)$/,'રાઇડ પૂરી · $1'],
[/^(.+) stamp earned\.$/,'$1 સ્ટેમ્પ મળ્યો.'],[/^(.+) stamp already in your Passport\.$/,'$1 સ્ટેમ્પ તમારા પાસપોર્ટમાં છે.'],[/^(\d+) of 9 in your Booz Passport\.$/,'તમારા Booz પાસપોર્ટમાં 9 માંથી $1.'],[/^(\d+) of 9 collected\.$/,'9 માંથી $1 મળ્યા.'],
[/^ unlocks after a clean ride in all 8 places — (\d) of 8 done$/,' બધી 8 જગ્યાએ અથડામણ વગરની રાઇડ પછી ખૂલશે: 8 માંથી $1 થઈ'],[/^Locked · (\d+) of 9 stamps$/,'લૉક છે · 9 માંથી $1 સ્ટેમ્પ'],[/^(YES|NO) · (\d)\/8 for Resort Escape$/,function(m){return T(m[1])+' · રિસોર્ટ એસ્કેપ માટે '+m[2]+'/8';}],
[/^Valid (\d+) days\.$/,'$1 દિવસ માન્ય.'],[/^Golden scooter · (before|at|past) (.+) · $/,function(m){return 'ગોલ્ડન સ્કૂટર · '+T(m[2])+({before:' પહેલાં',at:' પાસે',past:' પછી'})[m[1]]+' · ';}],[/^DOCKED · BOOZ SPOT · (.+)$/,'પાર્ક થયું · BOOZ સ્પોટ · $1'],
[/^(before|at|past) (.+) · $/,function(m){return m[2]+({before:' પહેલાં',at:' પાસે',past:' પછી'})[m[1]]+' · ';}]
];
function T(s){
  if(lang!=='gu')return s;
  if(D.hasOwnProperty(s))return D[s];
  var k=s.trim();if(!k)return s;
  if(k!==s&&D.hasOwnProperty(k))return s.replace(k,D[k]);
  for(var i=0;i<R.length;i++){var m=R[i][0].exec(s);if(m)return typeof R[i][1]==='function'?R[i][1](m):s.replace(R[i][0],R[i][1]);}
  return s;
}
/* text nodes remember their English, so switching back is exact */
function text(n){
  if(n.__gu!==n.nodeValue)n.__en=n.nodeValue;           /* the game wrote something new */
  var v=T(n.__en);if(v!==n.nodeValue)n.nodeValue=v;n.__gu=v;
}
function walk(root){
  if(root.nodeType===3){if(!(root.parentElement&&root.parentElement.closest('[data-keep]')))text(root);return;}
  if(root.nodeType!==1||root.closest('[data-keep]'))return;
  var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,{acceptNode:function(n){return n.nodeType===1&&n.hasAttribute('data-keep')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT;}}),n;
  for(n=w.currentNode;n;n=w.nextNode()){
    if(n.nodeType===3)text(n);
    else if(n.placeholder){if(!n.__ph)n.__ph=n.placeholder;n.placeholder=T(n.__ph);}
  }
}
var watched=[],seen=window.MutationObserver?new MutationObserver(function(list){
  if(lang!=='gu')return;                                 /* English costs nothing */
  list.forEach(function(m){if(m.type==='characterData')walk(m.target);else m.addedNodes.forEach(walk);});
}):null;
function watch(e){if(!e)return;watched.push(e);if(lang==='gu')walk(e);if(seen)seen.observe(e,{childList:true,characterData:true,subtree:true});}
window.BoozT=T;window.BoozLang=function(){return lang;};window.BoozWatch=watch;
window.BoozSetLang=function(v){
  lang=v==='gu'?'gu':'en';try{localStorage.setItem(KEY,lang);}catch(e){}
  document.documentElement.lang=lang;watched.forEach(walk);button();
  try{document.dispatchEvent(new Event('booz-lang'));}catch(e){}
};
var css=document.createElement('style');
/* wide letter-spacing and tight lines break Gujarati letters apart */
css.textContent='html[lang=gu] body *{letter-spacing:0!important}html[lang=gu] :is(h2,h3,.crash-title,.eyebrow,.loc-btn,.mode-btn,.big-btn,.mini-btn){line-height:1.3}html[lang=gu] :is(.loc-btn,.mode-btn) small{margin-top:0}'+
'#liveTag{margin-left:auto}#langBtn{flex:none;pointer-events:auto;height:36px;padding:0 5px;border-radius:99px;background:rgba(24,14,34,.62);border:1px solid var(--line);display:flex;align-items:center;font-weight:800;font-size:12.5px;color:var(--muted)}#langBtn span{padding:5px 9px;border-radius:99px;line-height:1.2}#langBtn .on{background:#fff8ee;color:#24121f}';
document.head.appendChild(css);
var b=document.createElement('button');b.id='langBtn';b.setAttribute('data-keep','');
function button(){b.innerHTML='<span'+(lang==='en'?' class="on"':'')+'>EN</span><span lang="gu"'+(lang==='gu'?' class="on"':'')+'>ગુજ</span>';b.setAttribute('aria-label',lang==='gu'?'Switch to English':'ગુજરાતીમાં બદલો');}
b.addEventListener('click',function(e){e.stopPropagation();window.BoozSetLang(lang==='gu'?'en':'gu');});
document.documentElement.lang=lang;button();
document.getElementById('masthead').appendChild(b);
/* sheets are hidden while riding; in the HUD only the short messages and buttons are watched */
['homeSheet','briefSheet','finishSheet','gameOverSheet','pauseMenu','passportOverlay','installSheet','lockMsg','toast','steerHint','bellBtn','brakeBtn','recenterBtn','fallback'].forEach(function(id){watch(document.getElementById(id));});
document.querySelectorAll('.hud-box .lbl').forEach(watch);
document.addEventListener('DOMContentLoaded',function(){setTimeout(function(){watch(document.getElementById('missSheet'));watch(document.getElementById('missPill'));},4000);});
})();
