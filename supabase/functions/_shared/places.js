/* Every state and union territory of India, its main cities, and the areas people
   pick inside the bigger cities. Plain data with no dependencies, used by engine.js.

   City names are saved on people's profiles and must be unique across India, so a
   name that exists in two states carries its state, like 'Bilaspur (Chhattisgarh)'.
   Never rename a city or area here: people who already picked it would stop matching. */

export const CITIES_BY_STATE = {
  'Andaman and Nicobar Islands': ['Port Blair'],
  'Andhra Pradesh': ['Amaravati', 'Anantapur', 'Chittoor', 'Eluru', 'Guntur', 'Kadapa', 'Kakinada', 'Kurnool', 'Nellore', 'Ongole', 'Rajahmundry', 'Srikakulam', 'Tirupati', 'Vijayawada', 'Visakhapatnam', 'Vizianagaram'],
  'Arunachal Pradesh': ['Itanagar', 'Naharlagun', 'Pasighat', 'Tawang'],
  'Assam': ['Bongaigaon', 'Dibrugarh', 'Guwahati', 'Jorhat', 'Nagaon', 'Silchar', 'Tezpur', 'Tinsukia'],
  'Bihar': ['Arrah', 'Aurangabad (Bihar)', 'Begusarai', 'Bhagalpur', 'Bihar Sharif', 'Chhapra', 'Darbhanga', 'Gaya', 'Hajipur', 'Katihar', 'Motihari', 'Munger', 'Muzaffarpur', 'Patna', 'Purnia', 'Samastipur', 'Sasaram', 'Siwan'],
  'Chandigarh': ['Chandigarh'],
  'Chhattisgarh': ['Ambikapur', 'Bhilai', 'Bilaspur (Chhattisgarh)', 'Durg', 'Jagdalpur', 'Korba', 'Naya Raipur', 'Raigarh', 'Raipur', 'Rajnandgaon'],
  'Dadra and Nagar Haveli and Daman and Diu': ['Daman', 'Diu', 'Silvassa'],
  'Delhi': ['Delhi'],
  'Goa': ['Mapusa', 'Margao', 'Panaji', 'Ponda', 'Vasco da Gama'],
  'Gujarat': ['Ahmedabad', 'Anand', 'Bharuch', 'Bhavnagar', 'Bhuj', 'Gandhidham', 'Gandhinagar', 'Jamnagar', 'Junagadh', 'Mehsana', 'Morbi', 'Navsari', 'Rajkot', 'Surat', 'Vadodara', 'Valsad', 'Vapi'],
  'Haryana': ['Ambala', 'Bahadurgarh', 'Faridabad', 'Gurugram', 'Hisar', 'Karnal', 'Kurukshetra', 'Manesar', 'Panchkula', 'Panipat', 'Rewari', 'Rohtak', 'Sirsa', 'Sonipat', 'Yamunanagar'],
  'Himachal Pradesh': ['Baddi', 'Bilaspur (Himachal Pradesh)', 'Dharamshala', 'Hamirpur (Himachal Pradesh)', 'Kullu', 'Mandi', 'Shimla', 'Solan', 'Una'],
  'Jammu and Kashmir': ['Anantnag', 'Baramulla', 'Jammu', 'Kathua', 'Srinagar', 'Udhampur'],
  'Jharkhand': ['Bokaro', 'Deoghar', 'Dhanbad', 'Giridih', 'Hazaribagh', 'Jamshedpur', 'Ramgarh', 'Ranchi'],
  'Karnataka': ['Ballari', 'Belagavi', 'Bengaluru', 'Bidar', 'Davanagere', 'Hassan', 'Hosapete', 'Hubballi-Dharwad', 'Kalaburagi', 'Mandya', 'Mangaluru', 'Manipal', 'Mysuru', 'Raichur', 'Shivamogga', 'Tumakuru', 'Udupi', 'Vijayapura'],
  'Kerala': ['Alappuzha', 'Kannur', 'Kasaragod', 'Kochi', 'Kollam', 'Kottayam', 'Kozhikode', 'Malappuram', 'Palakkad', 'Pathanamthitta', 'Thiruvananthapuram', 'Thrissur'],
  'Ladakh': ['Kargil', 'Leh'],
  'Lakshadweep': ['Kavaratti'],
  'Madhya Pradesh': ['Bhopal', 'Chhindwara', 'Dewas', 'Gwalior', 'Indore', 'Jabalpur', 'Katni', 'Pithampur', 'Ratlam', 'Rewa', 'Sagar', 'Satna', 'Singrauli', 'Ujjain'],
  'Maharashtra': ['Ahilyanagar (Ahmednagar)', 'Akola', 'Amravati', 'Chandrapur', 'Chhatrapati Sambhajinagar (Aurangabad)', 'Dhule', 'Jalgaon', 'Kolhapur', 'Latur', 'Mumbai', 'Nagpur', 'Nanded', 'Nashik', 'Navi Mumbai', 'Pune', 'Ratnagiri', 'Sangli', 'Satara', 'Solapur', 'Thane', 'Wardha'],
  'Manipur': ['Churachandpur', 'Imphal', 'Thoubal'],
  'Meghalaya': ['Jowai', 'Shillong', 'Tura'],
  'Mizoram': ['Aizawl', 'Champhai', 'Lunglei'],
  'Nagaland': ['Dimapur', 'Kohima', 'Mokokchung'],
  'Odisha': ['Angul', 'Balasore', 'Baripada', 'Berhampur', 'Bhubaneswar', 'Cuttack', 'Jharsuguda', 'Paradip', 'Puri', 'Rourkela', 'Sambalpur'],
  'Puducherry': ['Karaikal', 'Mahe', 'Puducherry', 'Yanam'],
  'Punjab': ['Amritsar', 'Bathinda', 'Firozpur', 'Hoshiarpur', 'Jalandhar', 'Ludhiana', 'Moga', 'Mohali', 'Pathankot', 'Patiala', 'Phagwara', 'Zirakpur'],
  'Rajasthan': ['Ajmer', 'Alwar', 'Bharatpur', 'Bhilwara', 'Bhiwadi', 'Bikaner', 'Jaipur', 'Jaisalmer', 'Jodhpur', 'Kota', 'Neemrana', 'Pali', 'Pilani', 'Sikar', 'Sri Ganganagar', 'Udaipur'],
  'Sikkim': ['Gangtok', 'Namchi', 'Rangpo'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Cuddalore', 'Dindigul', 'Erode', 'Hosur', 'Kanchipuram', 'Karur', 'Madurai', 'Nagercoil', 'Salem', 'Sriperumbudur', 'Thanjavur', 'Thoothukudi', 'Tiruchirappalli', 'Tirunelveli', 'Tiruppur', 'Vellore'],
  'Telangana': ['Adilabad', 'Hyderabad', 'Karimnagar', 'Khammam', 'Mahbubnagar', 'Nalgonda', 'Nizamabad', 'Sangareddy', 'Siddipet', 'Warangal'],
  'Tripura': ['Agartala', 'Dharmanagar', 'Udaipur (Tripura)'],
  'Uttar Pradesh': ['Agra', 'Aligarh', 'Ayodhya', 'Bareilly', 'Ghaziabad', 'Gorakhpur', 'Greater Noida', 'Hamirpur (Uttar Pradesh)', 'Jhansi', 'Kanpur', 'Lucknow', 'Mathura', 'Meerut', 'Mirzapur', 'Moradabad', 'Muzaffarnagar', 'Noida', 'Prayagraj', 'Raebareli', 'Saharanpur', 'Varanasi'],
  'Uttarakhand': ['Dehradun', 'Haldwani', 'Haridwar', 'Kashipur', 'Nainital', 'Pantnagar', 'Rishikesh', 'Roorkee', 'Rudrapur'],
  'West Bengal': ['Asansol', 'Bardhaman', 'Darjeeling', 'Durgapur', 'Haldia', 'Howrah', 'Kalyani', 'Kharagpur', 'Kolkata', 'Malda', 'Siliguri'],
};

export const STATES = Object.keys(CITIES_BY_STATE);
const STATE_OF = Object.fromEntries(STATES.flatMap((s) => CITIES_BY_STATE[s].map((c) => [c, s])));
export const stateOf = (city) => STATE_OF[city] || '';

// Saved in place of area names by people who are open to the whole city. It is the
// only choice in cities that have no area list below.
export const ANY_AREA = 'Any area';

// Bengaluru areas and which ones count as "nearby" (half points for commute).
const BENGALURU = {
  'Whitefield': ['Marathahalli', 'Brookefield', 'KR Puram'],
  'Brookefield': ['Whitefield', 'Marathahalli', 'KR Puram'],
  'Marathahalli': ['Whitefield', 'Brookefield', 'Bellandur', 'Indiranagar'],
  'KR Puram': ['Whitefield', 'Brookefield', 'Hebbal'],
  'Bellandur': ['Marathahalli', 'Sarjapur Road', 'HSR Layout', 'Koramangala'],
  'Sarjapur Road': ['Bellandur', 'HSR Layout', 'Electronic City'],
  'HSR Layout': ['Bellandur', 'Koramangala', 'BTM Layout', 'Sarjapur Road'],
  'Koramangala': ['HSR Layout', 'Indiranagar', 'BTM Layout', 'Bellandur'],
  'Indiranagar': ['Koramangala', 'Marathahalli', 'Domlur'],
  'Domlur': ['Indiranagar', 'Koramangala'],
  'BTM Layout': ['HSR Layout', 'Koramangala', 'JP Nagar', 'Electronic City'],
  'JP Nagar': ['BTM Layout', 'Electronic City'],
  'Electronic City': ['BTM Layout', 'JP Nagar', 'Sarjapur Road'],
  'Hebbal': ['Manyata Tech Park', 'Yelahanka', 'KR Puram'],
  'Manyata Tech Park': ['Hebbal', 'Yelahanka'],
  'Yelahanka': ['Hebbal', 'Manyata Tech Park']
};

// Other big cities: each inner list is one side of town. Areas in the same list
// count as "nearby" each other.
const ZONES = {
  'Ahmedabad': [['SG Highway', 'Bodakdev', 'Satellite', 'Prahlad Nagar', 'Vastrapur', 'Thaltej'], ['Navrangpura', 'Ashram Road', 'Paldi'], ['Gota', 'Chandkheda', 'Motera'], ['Maninagar', 'Nikol', 'Naroda']],
  'Bhopal': [['MP Nagar', 'Arera Colony', 'Habibganj'], ['Kolar Road', 'Hoshangabad Road'], ['Indrapuri', 'Ayodhya Bypass']],
  'Bhubaneswar': [['Patia', 'Infocity', 'Chandrasekharpur'], ['Jaydev Vihar', 'Nayapalli', 'Saheed Nagar'], ['Khandagiri', 'Old Town']],
  'Chandigarh': [['Sectors 1 to 17', 'Sectors 18 to 30'], ['Sectors 31 to 47', 'Sectors 48 to 63'], ['IT Park', 'Manimajra']],
  'Chennai': [['OMR', 'Sholinganallur', 'Thoraipakkam', 'Perungudi', 'Siruseri', 'Navalur'], ['Velachery', 'Adyar', 'Thiruvanmiyur', 'Taramani'], ['Guindy', 'Porur', 'Ramapuram', 'Vadapalani'], ['T Nagar', 'Nungambakkam', 'Mylapore', 'Anna Nagar'], ['Tambaram', 'Chromepet', 'Medavakkam'], ['Ambattur', 'Avadi']],
  'Coimbatore': [['Saravanampatti', 'Peelamedu', 'Kalapatti'], ['Gandhipuram', 'RS Puram', 'Saibaba Colony'], ['Singanallur', 'Ramanathapuram']],
  'Delhi': [['Connaught Place', 'Karol Bagh', 'Rajendra Nagar'], ['Saket', 'Malviya Nagar', 'Hauz Khas', 'Greater Kailash', 'Lajpat Nagar'], ['Nehru Place', 'Kalkaji', 'Okhla', 'Jasola'], ['Dwarka', 'Janakpuri', 'Rajouri Garden'], ['Rohini', 'Pitampura', 'North Campus'], ['Laxmi Nagar', 'Mayur Vihar', 'Preet Vihar'], ['Vasant Kunj', 'Aerocity', 'Mahipalpur']],
  'Greater Noida': [['Greater Noida West', 'Techzone 4'], ['Pari Chowk', 'Knowledge Park', 'Alpha', 'Beta']],
  'Gurugram': [['Cyber City', 'MG Road', 'DLF Phases 1 to 5', 'Udyog Vihar'], ['Golf Course Road', 'Golf Course Extension', 'Sector 56'], ['Sohna Road', 'Sector 49', 'Subhash Chowk'], ['Old Gurugram', 'Palam Vihar'], ['Dwarka Expressway', 'New Gurugram']],
  'Hyderabad': [['Gachibowli', 'HITEC City', 'Madhapur', 'Kondapur', 'Financial District', 'Manikonda'], ['Kukatpally', 'Miyapur', 'KPHB', 'Nizampet'], ['Ameerpet', 'Begumpet', 'Banjara Hills', 'Jubilee Hills', 'SR Nagar'], ['Secunderabad', 'Tarnaka', 'Uppal'], ['Dilsukhnagar', 'LB Nagar', 'Mehdipatnam']],
  'Indore': [['Vijay Nagar', 'Scheme 54', 'Super Corridor'], ['Palasia', 'Geeta Bhawan'], ['Bhawarkuan', 'Rajendra Nagar']],
  'Jaipur': [['Malviya Nagar', 'Jagatpura', 'Sitapura', 'Tonk Road'], ['C-Scheme', 'Bani Park', 'Raja Park'], ['Vaishali Nagar', 'Mansarovar', 'Ajmer Road']],
  'Kochi': [['Kakkanad', 'Infopark', 'Edappally', 'Kalamassery'], ['Palarivattom', 'Kaloor', 'MG Road'], ['Vyttila', 'Thrippunithura', 'Panampilly Nagar'], ['Aluva', 'Angamaly']],
  'Kolkata': [['Salt Lake', 'Sector V', 'New Town', 'Rajarhat'], ['Park Street', 'Ballygunge', 'Kasba', 'Gariahat'], ['Jadavpur', 'Tollygunge', 'Garia', 'Behala'], ['Dum Dum', 'Baguiati', 'Shyambazar']],
  'Lucknow': [['Gomti Nagar', 'Gomti Nagar Extension', 'Chinhat', 'Indira Nagar'], ['Hazratganj', 'Aliganj', 'Mahanagar'], ['Alambagh', 'Ashiyana', 'Sushant Golf City']],
  'Mumbai': [['Andheri East', 'Andheri West', 'Powai', 'Goregaon', 'Jogeshwari', 'Vile Parle'], ['Bandra', 'BKC', 'Khar', 'Santacruz', 'Kurla'], ['Malad', 'Kandivali', 'Borivali'], ['Lower Parel', 'Dadar', 'Worli', 'Prabhadevi'], ['Colaba', 'Fort', 'Churchgate'], ['Chembur', 'Ghatkopar', 'Vikhroli'], ['Mulund', 'Bhandup', 'Kanjurmarg']],
  'Mysuru': [['Hebbal', 'Vijayanagar', 'Gokulam'], ['Kuvempunagar', 'Saraswathipuram', 'Jayalakshmipuram']],
  'Nagpur': [['MIHAN', 'Wardha Road', 'Manish Nagar'], ['Dharampeth', 'Sadar', 'Civil Lines'], ['Hingna', 'Trimurti Nagar']],
  'Navi Mumbai': [['Airoli', 'Ghansoli', 'Rabale'], ['Vashi', 'Kopar Khairane', 'Sanpada', 'Nerul'], ['CBD Belapur', 'Kharghar', 'Seawoods', 'Panvel']],
  'Noida': [['Sector 15', 'Sector 16', 'Sector 18', 'Sector 27'], ['Sector 62', 'Sector 63', 'Sector 59'], ['Sector 50', 'Sector 51', 'Sector 76', 'Sector 78'], ['Sector 125', 'Sector 126', 'Sector 128'], ['Sector 135', 'Sector 137', 'Sector 142', 'Sector 150']],
  'Patna': [['Boring Road', 'Patliputra', 'Rajendra Nagar'], ['Kankarbagh', 'Patrakar Nagar'], ['Bailey Road', 'Danapur', 'Saguna More']],
  'Pune': [['Hinjewadi', 'Wakad', 'Baner', 'Balewadi', 'Aundh', 'Pimple Saudagar'], ['Kharadi', 'Viman Nagar', 'Wagholi', 'Kalyani Nagar', 'Yerawada'], ['Magarpatta', 'Hadapsar', 'Kondhwa', 'Undri'], ['Kothrud', 'Bavdhan', 'Karve Nagar', 'Warje'], ['Shivajinagar', 'Koregaon Park', 'Camp'], ['Pimpri', 'Chinchwad', 'Nigdi']],
  'Surat': [['Vesu', 'Piplod', 'Athwa'], ['Adajan', 'Pal', 'Rander'], ['Varachha', 'Katargam']],
  'Thane': [['Ghodbunder Road', 'Manpada', 'Kasarvadavali'], ['Thane West', 'Naupada', 'Wagle Estate'], ['Dombivli', 'Kalyan']],
  'Thiruvananthapuram': [['Technopark', 'Kazhakkoottam', 'Sreekaryam'], ['Pattom', 'Kesavadasapuram', 'Palayam'], ['Vattiyoorkavu', 'Peroorkada']],
  'Vadodara': [['Alkapuri', 'Gotri', 'Vasna Road'], ['Manjalpur', 'Makarpura'], ['Fatehgunj', 'Nizampura', 'Sama']],
  'Visakhapatnam': [['Rushikonda', 'Madhurawada', 'PM Palem'], ['MVP Colony', 'Siripuram', 'Dwaraka Nagar'], ['Gajuwaka', 'Steel Plant']],
};

// The areas people can pick in a city (empty when the city has no list).
export const areasIn = (city) => (city === 'Bengaluru' ? Object.keys(BENGALURU) : (ZONES[city] || []).flat());

// Areas next to this one.
export function nearbyTo(city, area) {
  if (city === 'Bengaluru') return BENGALURU[area] || [];
  return (ZONES[city] || []).find((z) => z.includes(area))?.filter((a) => a !== area) || [];
}
