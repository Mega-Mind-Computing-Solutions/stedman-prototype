// The one source of product and company data. Everything here comes from the original design
// exports; nothing was added. Where the exports give no value it is null and the page says so.
(function (root) {
  const SP = root.SP || (root.SP = {});

  SP.company = {
    name: 'Stedman Pharmaceuticals Pvt Ltd',
    address: 'No. 14 A, 3rd Cross Street, Nehru Nagar, Kottivakkam, Chennai – 600 041, India',
    email: 'contactus@stedmanpharma.com',
    phone: '+91 93459 56556',
    gstin: '33AABCS1429B1Z5',
    licence: 'TN/00002418'
  };

  // 5% is a placeholder (medicines, from 22 September 2025); an accountant must set the rate for each product.
  SP.rules = { gstRate: 0.05, freeDeliveryOver: 999 };
  // Trade account features are on; storing 'off' under stedman.trade hides them.
  try { SP.rules.trade = root.localStorage.getItem('stedman.trade') !== 'off'; } catch (e) { SP.rules.trade = true; }
  if (root.document) root.document.documentElement.classList.toggle('trade', SP.rules.trade);

  SP.segments = [
    { id: 'general-medicine', name: 'General Medicine' },
    { id: 'hospital-care', name: 'Hospital Care' },
    { id: 'dermatology', name: 'Dermatology' },
    { id: 'dentistry', name: 'Dentistry' },
    { id: 'paediatrics', name: 'Paediatrics' },
    { id: 'gynaecology', name: 'Gynaecology' },
    { id: 'orthopaedics', name: 'Orthopaedics' },
    { id: 'wellness', name: 'Wellness' }
  ];

  // Retail shoppers buy packs with an `mrp`; trade accounts buy packs with a `ptr` (excl. GST).
  const pair = (unit, mrp, caseLabel, ptr) => [
    { id: 'unit', label: unit, mrp, ptr: null, moq: 1 },
    { id: 'case', label: caseLabel, mrp: null, ptr, moq: 1 }
  ];
  const product = (id, name, sku, segment, form, ingredients, desc, img, packs, extra) =>
    Object.assign({ id, name, sku, segment, form, ingredients, desc, img, packs, usage: null, storage: null, hsn: null }, extra);

  SP.products = [
    product('drez-10-solution', 'Drez 10% Solution', 'ST-101', 'hospital-care', 'Solution', ['Povidone-Iodine IP 10% w/v'],
      'Broad-spectrum povidone-iodine microbicidal solution.', 'drez-solution', [
        { id: '100ml', label: '100 ml bottle', mrp: 165, ptr: 118, moq: 12 },
        { id: '500ml', label: '500 ml hospital pack', mrp: 540, ptr: 395, moq: 6 },
        { id: 'carton', label: 'Master carton (24 × 100 ml)', mrp: null, ptr: 2840, moq: 1 }
      ], {
        hsn: '30049099',
        composition: 'Each ml contains Povidone-Iodine IP 10% w/v (equivalent to 1% w/v available iodine) in a buffered aqueous vehicle.',
        usage: 'Apply undiluted to minor wounds, abrasions, lacerations and surgical prep sites. Allow to dry before applying a sterile dressing. For external use only.',
        storage: 'Store below 25°C in a dry place, protected from direct light. Keep the bottle tightly closed after use.',
        companions: ['drez-surgical-scrub', 'drez-10-ointment', 'drez-gargle', 'drez-10-tulle']
      }),
    product('aminorich-capsules', 'Aminorich Capsules', 'ST-104', 'general-medicine', 'Capsules', ['Amino acids', 'Vitamins', 'Iron', 'Zinc'],
      'Capsules with amino acids, vitamins, iron and zinc, for therapeutic use.', 'aminorich-capsules', pair("Strip of 15", 245, 'Case of 5 boxes (2 × 15 each)', 1890), { hsn: '30045020' }),
    product('contus-650-tablets', 'Contus 650 Tablets', 'ST-118', 'general-medicine', 'Tablets', ['Paracetamol IP 650 mg', 'Chlorpheniramine', 'Phenylephrine'],
      'Cold relief tablet combining paracetamol, chlorpheniramine and phenylephrine.', 'contus-650', pair('Strip of 10', 34, 'Box of 10 × 10', 245)),
    product('dentasep-gel', 'Dentasep Gel', 'ST-208', 'dentistry', 'Gel', ['Chlorhexidine Gluconate', 'Metronidazole', 'Lignocaine Hydrochloride'],
      'Antiseptic oral gel with lignocaine for gum and mucosal care.', 'dentasep-gel', pair('15 g tube', 98, 'Box of 20 × 15 g', 1420)),
    product('senzof-mouth-wash', 'Senzof Mouth Wash', 'ST-219', 'dentistry', 'Mouth wash', ['Potassium Nitrate', 'Sodium Fluoride'],
      'Desensitising fluoride oral rinse for daily protection.', 'senzof-mouth-wash', pair('150 ml bottle', 140, 'Case of 24 × 150 ml', 2410)),
    product('redermin-bathing-bar', 'ReDermin Bathing Bar', 'ST-312', 'dermatology', 'Bathing bar', ['pH 5.5 syndet', 'Oat protein'],
      'pH-balanced dermatological cleanser for sensitive skin.', 'redermin-bathing-bar', pair('75 g bar', 155, 'Carton of 36 bars', 3960)),
    product('xputum-ls-syrup', 'Xputum LS Syrup', 'ST-405', 'paediatrics', 'Syrup', ['Levosalbutamol', 'Ambroxol', 'Guaiphenesin'],
      'Mucolytic bronchodilator relief for productive cough.', 'xputum-ls-syrup', pair('100 ml bottle', 132, 'Case of 24 × 100 ml', 2290)),
    product('drez-surgical-scrub', 'Drez Surgical Scrub', null, 'hospital-care', 'Surgical scrub', null,
      'Pre-operative antiseptic hand and skin surgical scrub.', 'drez-scrub', pair('500 ml dispenser', 420, 'Case of 12 × 500 ml', 3680)),
    // Named only as companions on the Drez page: no segment, composition or trade pack size given.
    product('drez-10-ointment', 'Drez 10% Ointment', null, null, 'Ointment', null, null, 'drez-ointment',
      pair('10 g tube', 78, 'Trade pack (size to be confirmed)', 1120)),
    product('drez-gargle', 'Drez Gargle', null, null, 'Gargle', null, null, 'drez-gargle',
      pair('100 ml bottle', 152, 'Trade pack (size to be confirmed)', 2480)),
    product('drez-10-tulle', 'Drez 10% Tulle', null, null, 'Tulle dressing', null, null, 'drez-tulle',
      pair('10 pouches', 340, 'Trade pack (size to be confirmed)', 2650)),
    // JusDee names and strengths are as printed on the packs. Prices are placeholders.
    product('jusdee-400-drops', 'JusDee 400 Drops', null, 'paediatrics', 'Oral drops', ['Cholecalciferol 400 IU/ml'],
      'Cholecalciferol (vitamin D3) oral drops.', 'jusdee-400', [{ id: 'unit', label: 'Dropper bottle', mrp: 180, ptr: null, moq: 1 }]),
    product('jusdee-800-drops', 'JusDee 800 Drops', null, 'paediatrics', 'Oral drops', ['Cholecalciferol 800 IU/ml'],
      'Cholecalciferol (vitamin D3) oral drops.', 'jusdee-800', [{ id: 'unit', label: 'Dropper bottle', mrp: 210, ptr: null, moq: 1 }]),
    product('jusdee-1000-tablets', 'JusDee 1000 Tablets', null, 'wellness', 'Tablets', ['Cholecalciferol IP 1000 IU'],
      'Cholecalciferol (vitamin D3) tablets.', 'jusdee-1000', [{ id: 'unit', label: '3 × 10 tablets', mrp: 220, ptr: null, moq: 1 }])
  ];

  SP.kits = [
    { id: 'antiseptic', name: 'Monthly clinic antiseptic kit', lines: [['drez-10-solution', 'carton'], ['drez-surgical-scrub', 'case']] },
    { id: 'dental', name: 'Dental and oral care restock', lines: [['dentasep-gel', 'case'], ['senzof-mouth-wash', 'case']] }
  ];

  // A fictional account for demonstrations. Not a real business, person or licence.
  SP.demoAccount = { name: 'Demo Pharmacy (sample account)', gstin: '33ABCDE1234F1Z5', licence: 'DEMO-LICENCE-0001', phone: '9000000000', demo: true };
})(typeof window === 'undefined' ? globalThis : window);

// Company facts as published on stedmanpharma.com (read 29 December 2026). Not independently verified.
(function (root) {
  root.SP.published = {
    source: 'https://stedmanpharma.com',
    since: 1991,
    countries: 'over 30',
    factory: 'C-4, SIDCO Pharmaceutical Complex, Alathur, Thiruporur 603110, Tamil Nadu',
    area: 'more than 45,000 sq ft',
    lines: ['Oral tablet, capsule and powder', 'Oral liquid', 'Topical ointment, cream and gel', 'Topical solution', 'Topical powder'],
    markets: ['Angola', 'Barbados', 'Burundi', 'Cambodia', 'Conakry', 'Congo', 'Gambia', 'Ghana', 'Guyana', 'Honduras', 'Ivory Coast', 'Jamaica', 'Kenya', 'Liberia', 'Malawi', 'Maldives', 'Mauritania', 'Mauritius', 'Myanmar', 'Nigeria', 'Rwanda', 'Sierra Leone', 'Sri Lanka', 'Sultanate of Oman', 'Uganda', 'Zambia']
  };
})(typeof window === 'undefined' ? globalThis : window);
