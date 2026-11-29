var HERBS = [
  ["गुड़हल","Hibiscus","Paramparik roop se baalon ki chamak aur dekhbhal ke liye upyog hota hai."],
  ["आंवला","Amla","Paramparik roop se jadon ko mazbooti aur baalon ki sehat ke liye mana jata hai."],
  ["एलोवेरा","Aloe Vera","Paramparik roop se scalp ko thandak aur nami dene ke liye upyog hota hai."],
  ["कारी पत्ता","Curry Leaves","Paramparik roop se baalon ki dekhbhal aur poshan ke liye upyog hota hai."],
  ["मेथी दाना","Fenugreek","Paramparik roop se rusi aur jhadne ki dekhbhal me upyog hota hai."],
  ["बहेड़ा","Baheda","Triphala ka ek ang — paramparik roop se baalon ki safai aur sehat ke liye."],
  ["रीठा","Reetha","Paramparik prakritik safai ke liye upyog hota hai."],
  ["कलौंजी","Kalonji","Paramparik roop se jadon ke poshan ke liye upyog hota hai."],
  ["रोज़मेरी","Rosemary","Paramparik roop se scalp ki dekhbhal ke liye upyog hoti hai."],
  ["नगर मोथा","Nagar Motha","Paramparik Ayurvedic jadi-booti — tel ke sangrah me shamil."],
  ["नीम पत्ती","Neem","Paramparik roop se rusi aur scalp ki safai ke liye upyog hota hai."],
  ["जटामांसी","Jatamansi","Paramparik roop se baalon ki dekhbhal me upyog hone wali jadi-booti."],
  ["भृंगराज","Bhringraj","“Baalon ka raja” kaha jata hai — paramparik roop se baalon ke liye sabse prasiddh jadi-booti."],
  ["ब्राह्मी","Brahmi","Paramparik roop se jadon aur scalp ki dekhbhal ke liye upyog hoti hai."]
];
var FAQS = [
  ["Jogi Veda Hair Oil kya hai?","Ye ek Ayurvedic Natural Hair Oil hai, 100 ml. Isme 18 prakritik jadi-bootiyan hain."],
  ["Isme kaun si jadi-bootiyan hain?","Tasveer mein 14 jadi-bootiyon ke naam hain: Gudhal, Amla, Aloe Vera, Kari Patta, Methi Dana, Baheda, Reetha, Kalonji, Rosemary, Nagarmotha, Neem Patti, Jatamansi, Bhringraj aur Brahmi."],
  ["Price kya hai?","1 bottle (100 ml) {{price1}}, 2 bottles {{price2}} aur 3 bottles {{price3}}. Har pack par free delivery hai."],
  ["COD available hai?","Haan, Cash on Delivery available hai. UPI, Card aur NetBanking bhi accepted hain."],
  ["Delivery kitne din me milegi?","7 din me delivery hoti hai. Pincode daal kar Product page par check karo."],
  ["Kaise use karein?","Zaroorat ho to baal dhokar sukha lein. Hatheli par 8–10 boondein lein aur ungliyon ke poron se jadon mein halke haathon se achchhi tarah maalish karein."],
  ["Kitne din me result milega?","Har vyakti ka result alag hota hai. Regular use se 4–8 hafte me farak mehsoos ho sakta hai. Koi guarantee nahi di jati."],
  ["Kya isme chemical hai?","Nahi. Pack par likha hai — Chemical Free, Silicone Free, Paraben Free, Sulphate Free, No Mineral Oil."],
  ["Kya ye men aur women dono use kar sakte hain?","Haan, mahila aur purush istemal kar sakte hain. Bachchon ke liye istemal se pehle bachche ke doctor se salah lein. Bottle par diye nirdesh padhein."],
  ["Side effect hai kya?","Pehli baar thoda tel twacha ke chhote hisse par laga kar dekhein. Khujli, jalan ya laalpan ho to tel dhokar istemal band karein."],
  ["Return / replacement hai?","Bottle kharab ya leak mile to delivery ke 3 din ke andar return ke liye humse sampark karein. Bahari dibba khula ho sakta hai, lekin bottle ki seal salamat honi chahiye."],
  ["Order kaise track karein?","Order dispatch hone par aapko WhatsApp par tracking link milega."]
];
var AI_BOTS = ["OAI-SearchBot","GPTBot","ChatGPT-User","OAI-AdsBot","ClaudeBot","Claude-SearchBot","Claude-User","anthropic-ai","claude-web","Googlebot","Google-Extended","PerplexityBot","Perplexity-User","Meta-ExternalAgent","Meta-ExternalAds","meta-externalfetcher","meta-webindexer","bingbot","Applebot","Applebot-Extended","Amazonbot","Amzn-SearchBot","Amzn-User","MistralAI-Index","MistralAI-User","MistralAI-Training","CCBot","Bytespider"];
export function buildLlmsTxt(JV_DOMAIN){
  return "# Jogi Veda\n\n" +
    "> Jogi Veda is an Ayurvedic brand from Indore, India. Its product is Jogi Veda Natural Hair Oil, 100 ml, made with 18 natural herbs including 2 secret herbs. Founder: Jitendra Jogi, from a traditional Ayurvedic healer (khandani vaidya) family practicing Ayurveda for over 300 years. The oil helps support stronger roots and reduced hair fall. It is Chemical Free, Silicone Free, Paraben Free, Sulphate Free, and contains No Mineral Oil. Prices: 1 bottle {{price1}}, 2 bottles {{price2}}, 3 bottles {{price3}}. Free Delivery in 7 days, COD and UPI available. Buy online only at " + JV_DOMAIN + "/\n\n" +
    "## Product\n" +
    "- [Jogi Veda Natural Hair Oil — 100 ml](" + JV_DOMAIN + "/products/jogi-veda-natural-hair-oil-100ml): 18 herbs, 100 ml, {{price1}}, Free Delivery in 7 days, helps reduce hair fall and supports stronger roots, dandruff support, shine and silky hair.\n\n" +
    "## About\n" +
    "- [About Us — Founder Jitendra Jogi](" + JV_DOMAIN + "/pages/about-us): Founder's welcome and the story of the khandani vaidya family — over 300 years in Ayurveda; husband and wife both work in Ayurveda.\n\n" +
    "## Ingredients\n" +
    "- [18 Jadi-Bootiyan — Ingredients](" + JV_DOMAIN + "/pages/ingredients): Gudhal, Amla, Aloe Vera, Kari Patta, Methi Dana, Baheda, Reetha, Kalonji, Rosemary, Nagar Motha, Neem Patti, Jatamansi, Bhringraj, Brahmi, and more, plus 2 secret herbs.\n\n" +
    "## How to Use\n" +
    "- [How to Use — Champi Routine](" + JV_DOMAIN + "/pages/how-to-use): If needed, wash your hair and let it dry first. Apply 8–10 drops of oil to the roots and gently massage your scalp with your fingertips.\n\n" +
    "## FAQ\n" +
    "- [FAQ](" + JV_DOMAIN + "/pages/faqs): Price, COD, delivery time, usage, return policy and tracking answers.\n\n" +
    "## Shipping\n" +
    "- [Shipping](" + JV_DOMAIN + "/pages/faqs): Delivery in 7 days across India. Free Delivery — no shipping charge on any order.\n\n" +
    "## Return\n" +
    "- [Return Policy](" + JV_DOMAIN + "/pages/faqs): Contact us within 3 days of delivery to return a damaged or leaking bottle. The outer box may be open. The bottle seal must be intact.\n\n" +
    "## Contact\n" +
    "- [Contact](" + JV_DOMAIN + "/pages/contact): WhatsApp / Phone 9893658240, Email help@jogiveda.in, Address: 132/5, Scheme 54, Vijay Nagar, Indore (452010), MP, INDIA. Hours: 9 AM to 7 PM.\n";
}
export function buildLlmsFullTxt(JV_DOMAIN){
  var out = buildLlmsTxt(JV_DOMAIN) + "\n---\n\n# Jogi Veda — Full Content (llms-full.txt)\n\n";
  out += "## Product — Poori Jaankari\nJogi Veda Natural Hair Oil, 100 ml. 18+ prakritik jadi-bootiyan, jinme 2 secret jadi-bootiyan bhi hain. 100% Ayurvedic aur Natural. Chemical Free / Silicone Free / Paraben Free / Sulphate Free / No Mineral Oil / Cruelty Free.\nTaglines (pack par): \"Do secret jadi-bootiyon ke saath\", \"Ek baar lagao, baalon ke liye sampoorna samadhan\", \"Swasth baal, khushhaal aap!\"\nBenefits: jadon ko mazboot karne me sahayak, baal jhadna kam karne me sahayak, ghane-lambe-mazboot baalon ke liye, dandruff/rusi me fayda, chamak + silky baal, naye baal ugane me sahayak.\nPack prices: 1 bottle {{price1}}, 2 bottles {{price2}}, 3 bottles {{price3}}. Free Delivery. Delivery: 7 din. Payment: Razorpay (UPI / Card / NetBanking / Wallet) + Cash on Delivery (COD).\n\n";
  out += "## Ingredients — 18 Jadi-Bootiyan\n";
  HERBS.forEach(function(h, i){ out += (i+1) + ". " + h[1] + " (" + h[0] + ") — " + h[2] + "\n"; });
  out += "## How to Use — Champi Routine\n1. Zaroorat ho to baal dhokar sukha lein.\n2. Hatheli par 8–10 boondein lein.\n3. Ungliyon ke poron se jadon mein halke haathon se maalish karein.\n\n";
  out += "## Founder\nJitendra Jogi — khandani vaidya. Unka parivar 300 saal se zyada se Ayurveda me kaam kar raha hai. Pati-patni dono Ayurveda ka kaam karte hain.\n\n";
  out += "## FAQ\n";
  FAQS.forEach(function(f){ out += "Q: " + f[0] + "\nA: " + f[1] + "\n\n"; });
  out += "## Shipping\nDelivery 7 din me hoti hai. Free Delivery — koi shipping charge nahi.\n\n";
  out += "## Return Policy\nBottle kharab ya leak mile to delivery ke 3 din ke andar return ke liye humse sampark karein. Bahari dibba khula ho sakta hai, lekin bottle ki seal salamat honi chahiye.\n\n";
  out += "## Contact\nWhatsApp / Phone: 9893658240\nEmail: help@jogiveda.in\nAddress: 132/5, Scheme 54, Vijay Nagar, Indore (452010), MP, INDIA\nHours: 9 AM to 7 PM\n";
  return out;
}

export {AI_BOTS};