/**
 * Aesthetic Aura Clinic — Unified Clinic Database & Sync Engine
 * Powers both the public patient website (Treatments, Blog Journal & Online Booking)
 * and the full Web Admin Clinic Management System.
 *
 * Storage: Browser localStorage + JSON Backup/Restore + optional Supabase Cloud Sync.
 */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'aa_clinic_db_v1';
  const CART_KEY = 'aa_shop_cart_v1';

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function formatCurrency(val) {
    const n = Number(val || 0);
    return `Rs. ${Math.round(n).toLocaleString('en-PK')}`;
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function offsetDateISO(daysDelta) {
    const d = new Date();
    d.setDate(d.getDate() + daysDelta);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function monthISO(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }

  function formatDateDisplay(isoStr) {
    if (!isoStr) return '—';
    const d = new Date(isoStr.length === 10 ? isoStr + 'T00:00:00' : isoStr);
    if (Number.isNaN(d.getTime())) return isoStr;
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function formatTime12h(timeStr) {
    if (!timeStr) return '—';
    const parts = String(timeStr).split(':');
    if (parts.length < 2) return timeStr;
    let h = parseInt(parts[0], 10);
    const m = parts[1].slice(0, 2);
    if (Number.isNaN(h)) return timeStr;
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  }

  function normalizePhone(phone) {
    return String(phone || '').replace(/\D/g, '');
  }

  function toWhatsAppPhone(phone, fallback) {
    const clean = normalizePhone(phone);
    if (!clean) return fallback || '923000140566';
    if (clean.startsWith('00')) return clean.slice(2);
    if (clean.startsWith('0')) return '92' + clean.slice(1);
    if (clean.length === 10 && clean.startsWith('3')) return '92' + clean;
    return clean;
  }

  function slugify(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || ('post-' + Date.now());
  }

  function estimateReadTime(content) {
    const words = String(content || '').trim().split(/\s+/).filter(Boolean).length;
    const mins = Math.max(2, Math.round(words / 200));
    return `${mins} min read`;
  }

  function defaultSettings() {
    return {
      clinicName: 'Aesthetic Aura',
      subtitle: 'By Dr. Maryum Qazi',
      tagline: 'Advanced Skin & Laser Clinic',
      phone: '0300 0140566',
      whatsapp: '923000140566',
      email: 'appointments@aestheticauraclinic.pk',
      instagram: 'https://www.instagram.com/drmaryumqazi/',
      instagramHandle: '@drmaryumqazi',
      facebook: 'https://www.facebook.com/',
      address: 'Ground Floor, Shop #1, City Center Plaza, Gate #1, New City Phase 2, Wah Cantt, Punjab 47040',
      shortAddress: 'Shop #1, City Center Plaza, New City Phase 2, Wah Cantt',
      hours: 'Mon – Sat · 11:00 AM – 8:00 PM',
      shipping_fee: 250,
      free_shipping_threshold: 5000,
      bank_account_title: 'Aesthetic Aura Clinic — Dr. Maryum Qazi',
      bank_wallet: '0300 0140566 (JazzCash / Easypaisa / Raast)',
      reminder_template: 'Assalam-o-Alaikum {patient}! This is a gentle visit reminder from {clinic} ({subtitle}) for your {service} appointment on {date} at {time}. Location: {address}. Please reply to confirm or let us know if you need to reschedule.',
      admin_password: 'admin12345',
      action_password: '',
      booking_enabled: true,
      booking_notice: '',
    };
  }

  function defaultBlogs() {
    return [
      {
        id: 1,
        slug: 'understanding-acne-and-post-acne-scarring',
        title: 'Understanding Acne & Post-Acne Scarring: A Dermatologist’s Clinical Guide',
        category: 'Clinical Dermatology',
        author: 'Dr. Maryum Qazi',
        date: '2026-12-18',
        readTime: '3 min read',
        image: 'assets/images/clinic-care.jpg',
        excerpt: 'Why recurring breakouts rarely respond to harsh face washes, how dermatologists classify acne types, and the safest clinical sequence for clearing both active lesions and stubborn scars.',
        status: 'published',
        content: `Acne is one of the most misunderstood skin conditions in South Asian dermatology. Many patients arrive at our clinic in Wah Cantt after months of trying over-the-counter scrubs, toothpaste spot treatments, or steroid-laced fairness creams that silently damage the skin barrier while leaving deeper inflammation untouched. Effective acne treatment begins by understanding what is actually happening inside the pilosebaceous unit rather than attacking the surface of the skin.

## Why Breakouts Keep Returning

Four biological mechanisms drive acne simultaneously: excess sebum production influenced by androgen sensitivity, irregular shedding of dead skin cells inside the pore lining, overgrowth of Cutibacterium acnes bacteria, and localized inflammatory signaling. When a routine targets only surface oil with drying cleansers, the skin barrier dehydrates, irritation spikes, and rebound congestion often makes breakouts worse within weeks.

Hormonal shifts, chronic stress, high-glycemic diets, occlusive hair oils, and unverified cosmetic creams can all amplify these triggers. During a clinical consultation at Aesthetic Aura, we examine not only your current breakouts but also your medical history, menstrual or hormonal patterns, ongoing medications, and skincare habits before designing a realistic plan.

## Treating Active Acne Before Scars

A common mistake is rushing straight into aggressive scar procedures while active inflammatory nodules or pustules are still appearing. In medical dermatology, stability always comes first. Depending on severity, first-line medical therapy may combine gentle non-stripping cleansing, targeted topical retinoids, benzoyl peroxide or azelaic acid, barrier-repair moisturizers, and when clinically indicated, short supervised oral prescriptions.

Once inflammation is controlled, mild clinic procedures such as salicylic or mandelic chemical peels and medical comedone extraction help decongest stubborn whiteheads and blackheads without causing post-inflammatory hyperpigmentation.

## Addressing Post-Acne Marks and True Scars

Patients often group all leftover blemishes together, yet flat red or brown marks behave very differently from indented scars. Flat brown spots (post-inflammatory hyperpigmentation) respond reliably to broad-spectrum SPF 50+ sun protection, prescription tyrosinase inhibitors, azelaic acid, and carefully calibrated Q-Switch laser toning.

True textural scars—such as rolling, boxcar, or ice-pick depressions—require dermal collagen remodeling. At Aesthetic Aura, PRP Face with Microneedling is one of our most trusted protocols for textural recovery because autologous growth factors accelerate healing while medical-depth microneedling stimulates fresh collagen along the scar base with minimal risk to melanin-rich skin.

## Building Patience Into Your Routine

Healthy skin renewal takes time. Most medical acne plans require six to twelve weeks of consistent care before clear transformation stabilizes, and scar remodeling continues progressively for months after each session. Skipping appointments, switching cleansers every week, or adding unprescribed bleaching creams interrupts the healing cycle and forces the skin barrier to start over from scratch.

At Aesthetic Aura, every acne patient receives written home-care guidance paired with realistic milestone reviews so you always know what to expect at week four, week eight, and beyond. Avoiding picking, changing pillowcases frequently, wearing non-comedogenic SPF 50+ sunscreen daily, and following a dermatologist-supervised plan protects both your skin clarity and your long-term confidence.`,
      },
      {
        id: 2,
        slug: 'hydrafacial-vs-traditional-facials-skin-barrier',
        title: 'HydraFacial vs. Traditional Facials: What Actually Happens Beneath Your Skin Barrier',
        category: 'Facials & Glow',
        author: 'Dr. Maryum Qazi',
        date: '2026-12-12',
        readTime: '3 min read',
        image: 'assets/images/clinic-hero.jpg',
        excerpt: 'A clear look at how medical vortex hydro-dermabrasion differs from salon steam-and-scrub facials, who benefits most, and how often to schedule maintenance sessions.',
        status: 'published',
        content: `For years, getting a facial meant enduring heavy steam, gritty physical scrubs, painful manual squeezing, and heavily fragranced creams that left sensitive skin flushed for days. While traditional salon facials can feel temporarily relaxing, they frequently disrupt the protective lipid barrier and worsen melasma, rosacea, or acne-prone skin.

## How Medical HydraFacial Technology Works

Our Signature HydraFacial at Aesthetic Aura uses controlled, medical-grade vortex hydro-dermabrasion instead of abrasive crystals or aggressive manual extraction. Each session moves smoothly through four calibrated steps: gentle lymphatic and surface cleansing, mild glycolic-salicylic acid resurfacing to loosen pore debris, painless vacuum-assisted vortex extraction, and targeted infusion of antioxidants, peptides, and hyaluronic acid.

Because exfoliation and hydration happen simultaneously in a closed liquid stream, pores are cleared without micro-tears or capillary trauma. Even patients preparing for an upcoming wedding, family event, or formal dinner leave the treatment room with visibly calmer, brighter skin and zero social downtime.

## Why Your Skin Barrier Matters

The outermost layer of skin—the stratum corneum—acts like a brick-and-mortar shield holding hydration in while keeping allergens, pollution, and irritants out. Over-steaming dilates superficial capillaries and increases transepidermal water loss, whereas harsh bleach-based polishes strip essential ceramides. Over time, a compromised barrier leads to dullness, stinging when applying moisturizer, and patchy pigmentation.

Medical-grade hydradermabrasion respects this biology. By softening sebum plugs gently and immediately replenishing humectants and antioxidants, the skin looks luminous because it is genuinely hydrated and smooth—not irritated or temporarily bleached.

## Who Sees the Best Results

Signature HydraFacial protocols are adaptable across almost every skin profile in Wah Cantt's fluctuating climate. Oily and congested skin benefits from cleaner pores and reduced blackheads around the nose and chin. Dry, dehydrated skin gains immediate plumpness and softer fine lines. Patients managing dullness or early sun damage appreciate the even glow that supports their daily home skincare regimen.

During your visit, we customize serum boosters and suction intensity to your exact sensitivity level. If you have active cystic acne or an open skin infection, Dr. Maryum Qazi will first stabilize inflammation medically before clearing you for facial resurfacing.

## Maintenance and Post-Facial Care

A single HydraFacial delivers an immediate healthy sheen lasting roughly two to four weeks, while monthly maintenance sessions help keep pores refined and skin tone consistent year-round. Many brides, grooms, and working professionals schedule their first session four to six weeks before a major occasion so we can observe how their skin responds and fine-tune booster serums ahead of their pre-event appointment.

After your visit, keep your evening routine calm and restorative for twenty-four hours: avoid saunas, heavy steam, physical scrubs, or strong exfoliating acids, apply a gentle ceramide moisturizer, and protect your fresh radiance every morning with broad-spectrum SPF 50+. Pairing monthly clinical hydration with disciplined home care keeps your complexion resilient through both summer heat and winter dryness.`,
      },
      {
        id: 3,
        slug: 'q-switch-laser-toning-pigmentation-south-asian-skin',
        title: 'Q-Switch Laser Toning & Pigmentation Care for South Asian Skin Tones',
        category: 'Laser Treatments',
        author: 'Dr. Maryum Qazi',
        date: '2026-12-05',
        readTime: '3 min read',
        image: 'assets/images/clinic-suite.jpg',
        excerpt: 'Why melanin-rich skin requires carefully calibrated laser energy, how Q-Switch Nd:YAG toning breaks down stubborn dark spots safely, and why session logs protect your results.',
        status: 'published',
        content: `Uneven skin tone, sun-induced dark spots, freckles, and stubborn melasma are among the top reasons patients visit Aesthetic Aura. Yet treating pigmentation in Fitzpatrick skin types III to V—common across Pakistan—requires deep respect for melanocyte biology. Overly aggressive heat or poorly calibrated devices can trigger rebound darkening rather than clarity.

## The Science Behind Q-Switch Nd:YAG Laser Toning

Q-Switch laser systems deliver ultra-short nanosecond pulses of targeted light energy—most commonly at the 1064 nm wavelength for deeper, safer penetration in South Asian skin. Instead of burning or peeling away the outer epidermis, this photoacoustic energy shatters microscopic clusters of excess melanin into tiny fragments that your body's natural lymphatic system gradually clears over the following weeks.

Because energy is delivered rapidly at controlled fluence levels, surrounding healthy tissue stays cool and intact. Treatments typically take thirty to forty minutes, feel like a gentle warm tingling across the face, and allow patients to return to daily work immediately afterward.

## Why Calibration and Session Tracking Are Non-Negotiable

No two pigmentation cases are identical. Superficial sun spots, post-acne marks, and dermal melasma sit at different depths and respond differently to energy density. At Aesthetic Aura, every laser session is logged inside our clinical software with exact device settings, session number, energy in Joules, skin reaction, and doctor notes.

Tracking these clinical parameters ensures gradual, safe progression across a structured series—usually four to six sessions spaced three to four weeks apart—rather than guesswork. Combined with the Black Doll Carbon Laser Peel when oil control and pore tightening are also goals, Q-Switch toning offers remarkable overall clarity.

## Pairing Laser Therapy With Medical Home Care

Lasers are powerful tools, but they cannot outwork unprotected UV exposure or active hormonal triggers on their own. Melasma in particular is sensitive to sunlight, visible light, and even kitchen heat. For lasting clarity, we pair in-clinic laser toning with doctor-prescribed topical brightening agents (such as azelaic acid, niacinamide, or carefully supervised retinoids) and strict daily sunscreen use.

## What to Expect After Your Session

Mild pinkness or a subtle warm sensation may appear for one to two hours after treatment and settles quickly with a soothing centella or ceramide recovery gel. Unlike ablative resurfacing lasers, Q-Switch laser toning causes no peeling sheets, no crusting, and no disruption to your work or family schedule.

For five days following each session, pause strong exfoliating acids, grainy scrubs, and topical retinols, avoid prolonged midday sun or direct kitchen heat, and reapply broad-spectrum SPF 50+ every three hours whenever outdoors. Patients also benefit from keeping skin well-hydrated with a gentle fragrance-free moisturizer so barrier lipids remain strong between visits. With steady adherence and doctor-calibrated progression, skin clarity builds smoothly session after session without risking rebound pigmentation.`,
      },
      {
        id: 4,
        slug: 'prp-microneedling-face-and-hair-recovery-guide',
        title: 'PRP Face & Hair Microneedling: Recovery Timeline, Collagen Science & Aftercare',
        category: 'Skin & Hair Restoration',
        author: 'Dr. Maryum Qazi',
        date: '2026-11-26',
        readTime: '3 min read',
        image: 'assets/images/clinic-care.jpg',
        excerpt: 'How platelet-rich plasma works with medical microneedling to rebuild collagen and strengthen hair follicles, plus our complete day-by-day aftercare checklist.',
        status: 'published',
        content: `Platelet-Rich Plasma (PRP) paired with medical microneedling has earned a lasting place in evidence-based aesthetic medicine because it harnesses your body's own regenerative biology rather than relying on synthetic fillers or harsh resurfacing chemicals. Whether performed for facial rejuvenation or thinning hair, understanding the science and aftercare helps you achieve the strongest results.

## How PRP and Microneedling Work Together

The procedure begins with a small, sterile blood draw similar to a routine lab test. The sample is spun in a calibrated medical centrifuge to separate golden platelet-rich plasma—a concentrated layer naturally rich in growth factors including PDGF, VEGF, and TGF-beta that signal tissue repair, micro-circulation, and new collagen synthesis.

For the face, a medical microneedling device creates controlled microscopic channels at customized depths across the cheeks, forehead, and acne-scarred zones. Applying concentrated PRP directly over and into these micro-channels delivers growth factors deep into the dermis, softening fine lines, refining enlarged pores, improving elasticity, and gradually lifting indented acne scars.

For hair restoration, PRP combined with scalp microneedling stimulates dormant hair follicles, extends the active growth (anagen) phase, reduces excessive shedding, and improves overall shaft thickness—particularly when started early in male or female pattern thinning alongside proper nutritional and medical assessment.

## Your Day-by-Day Recovery Timeline

Immediately after PRP Face with Microneedling, your skin will look mildly flushed—similar to a light sunburn—and may feel slightly warm or tight. Within twenty-four to forty-eight hours, redness subsides dramatically. Between days three and five, subtle dryness or light flaking can occur as fresh epidermal cells renew. Collagen remodeling underneath the surface continues steadily for four to eight weeks after each appointment.

## Essential Microneedling Aftercare Don’ts

Protecting freshly treated micro-channels during the first week directly determines how smoothly your skin heals. At Aesthetic Aura, we advise every patient to follow these core aftercare guidelines:

Avoid all makeup for the first twenty-four hours so pores remain clean and unobstructed. Do not touch, pick, or scratch healing skin. Pause all exfoliating acids, vitamin C serums, retinols, and facial scrubs for seven days. Skip intense workouts, saunas, steam rooms, swimming, and hot baths for forty-eight to seventy-two hours to prevent excess heat and bacterial irritation. Avoid shaving treated facial areas for seven days and wait at least two weeks before scheduling any injectable treatments.

Above all, avoid direct sun exposure and wear a gentle, broad-spectrum SPF 50+ sunscreen once cleared by your doctor. Stay well hydrated, sleep on a clean pillowcase the first two nights, and use only the gentle cleanser and soothing barrier gel recommended at your appointment. For PRP Hair patients, avoid washing the scalp for twelve to twenty-four hours and skip harsh styling sprays or chemical dyes for several days so follicular micro-channels remain calm.

Most patients see optimal skin smoothness and hair density improvements with a structured series of three to four sessions spaced four weeks apart, followed by occasional maintenance visits guided by Dr. Maryum Qazi.`,
      },
      {
        id: 5,
        slug: 'daily-sun-protection-and-skin-barrier-health',
        title: 'Daily Sun Protection & Skin Barrier Health: Why SPF 50+ Decides Your Clinical Results',
        category: 'Barrier & Skincare',
        author: 'Dr. Maryum Qazi',
        date: '2026-11-18',
        readTime: '3 min read',
        image: 'assets/images/clinic-hero.jpg',
        excerpt: 'Why even the best laser or serum cannot succeed without daily broad-spectrum sunscreen, how to apply the two-finger rule properly, and building a calm minimalist skincare routine.',
        status: 'published',
        content: `If dermatologists around the world could leave patients with a single daily habit that protects both youthful elasticity and an even complexion, it would be consistent, generous broad-spectrum sun protection. Yet in clinical practice, sunscreen remains the most frequently skipped or under-applied step—even among patients investing faithfully in advanced laser and rejuvenation treatments.

## UVA, UVB, and Why Indoor Light Still Matters

Ultraviolet radiation reaches our skin in two primary forms. UVB rays are strongest during midday hours and cause visible sunburn and surface tanning. UVA rays, however, remain steady from sunrise to sunset, penetrate clouds and ordinary window glass, and travel deeper into the dermis where they break down collagen fibers and stimulate stubborn melasma and dark spots.

In Pakistan's bright, high-UV climate, brief daily moments—walking to your car, sitting beside a sunlit window, or running quick afternoon errands—add up rapidly. Without daily SPF 50+ PA+++ protection, freshly treated pigmentation rebounds quickly and premature fine lines develop years earlier than genetics alone would dictate.

## The Two-Finger Rule and Proper Reapplication

One reason patients feel their sunscreen is not working is simply using too little. Laboratory SPF ratings are measured using two milligrams of product per square centimeter of skin. For the average face and neck, that equals roughly two full finger-lengths of sunscreen—about a quarter to half a teaspoon—applied fifteen minutes before stepping outdoors.

If you spend extended hours outside, near bright windows, or driving, reapplying every two to three hours maintains true protection. Modern dermatologist-formulated sunscreens—such as lightweight, non-greasy formulations enriched with Centella Asiatica and antioxidants like Vitamin C and E—layer comfortably under daily wear without leaving a heavy white cast or clogging acne-prone pores.

## Minimalist Barrier Care Beats Ten-Step Routines

Social media trends often encourage layering multiple strong acids, scrubs, and active serums every evening. In reality, calm, radiant skin almost always comes from a simple, disciplined routine built around three pillars: a gentle non-stripping cleanser, one targeted clinical treatment step matched to your diagnosis, and dependable barrier hydration paired with morning SPF.

When your lipid barrier is calm and protected from UV inflammation, clinical treatments such as HydraFacials, chemical peels, Q-Switch laser toning, and PRP microneedling deliver noticeably deeper, longer-lasting results with faster recovery. Even simple habits—applying sunscreen down to the neck and ears, wearing sunglasses outdoors, and choosing fragrance-free barrier creams after active procedures—compound visibly over years.

If you are unsure which cleanser, moisturizer, or SPF texture suits your oily, combination, or sensitive skin, a brief consultation at Aesthetic Aura in New City Phase 2, Wah Cantt helps replace trial-and-error shopping with a clear medical plan. Skin health is never about chasing artificial fairness—it is about protecting clear, resilient, comfortable skin at every age.`,
      },
    ];
  }

  function defaultServices() {
    const now = new Date().toISOString();
    return [
      {
        id: 1,
        name: 'Signature Hydrafacial',
        department: 'Facials & Glow',
        cost: 8000,
        duration: '45 min',
        image: 'assets/images/treatments/signature-hydrafacial.jpg',
        description: 'Deep medical-grade pore cleansing, gentle exfoliation, hydration infusion, and barrier radiance with zero downtime.',
        featured: true,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 2,
        name: 'PRP Face with Microneedling',
        department: 'Skin Rejuvenation',
        cost: 12000,
        duration: '60 min',
        image: 'assets/images/treatments/prp-face-microneedling.jpg',
        description: 'Autologous platelet-rich plasma paired with medical microneedling to boost collagen, refine pores, soften acne scars, and restore texture.',
        featured: true,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 3,
        name: 'Acne & Acne Scar Solution',
        department: 'Clinical Dermatology',
        cost: 6000,
        duration: '40 min',
        image: 'assets/images/treatments/acne-scar-solution.jpg',
        description: 'Personalized dermatologist-led protocol targeting active breakouts, excess sebum, clogged pores, and post-acne scarring.',
        featured: true,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 4,
        name: 'Pigmentation & Dark Spots Treatment',
        department: 'Clinical Dermatology',
        cost: 7500,
        duration: '45 min',
        image: 'assets/images/treatments/pigmentation-dark-spots.jpg',
        description: 'Targeted brightening and melasma protocols to reduce sun spots, hormonal pigmentation, and uneven tone safely.',
        featured: true,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 5,
        name: 'Q-Switch Laser Toning',
        department: 'Laser Treatments',
        cost: 9000,
        duration: '35 min',
        image: 'assets/images/treatments/q-switch-laser-toning.jpg',
        description: 'Precision non-ablative laser toning for stubborn pigmentation, dullness, freckles, and overall skin clarity.',
        featured: true,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 6,
        name: 'PRP Hair with Microneedling',
        department: 'Hair Restoration',
        cost: 11000,
        duration: '50 min',
        image: 'assets/images/treatments/prp-hair-microneedling.jpg',
        description: 'Targeted scalp growth-factor therapy to strengthen hair follicles, reduce shedding, and improve density.',
        featured: true,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 7,
        name: 'Black Doll Facial (Carbon Laser)',
        department: 'Laser Treatments',
        cost: 8500,
        duration: '45 min',
        image: 'assets/images/treatments/black-doll-carbon-laser.jpg',
        description: 'Activated carbon peel paired with Q-Switch laser for deep oil control, tightened pores, and immediate smoothness.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 8,
        name: 'Laser Hair Removal',
        department: 'Laser Treatments',
        cost: 10000,
        duration: '45 min',
        image: 'assets/images/treatments/laser-hair-removal.jpg',
        description: 'Safe, comfortable diode laser reduction tailored to South Asian skin tones with calibrated energy tracking each session.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 9,
        name: 'BB Glow Brightening Facial',
        department: 'Facials & Glow',
        cost: 9500,
        duration: '50 min',
        image: 'assets/images/treatments/bb-glow-facial.jpg',
        description: 'Gentle nano-infusion brightening serum facial for a soft, luminous, even-toned complexion.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 10,
        name: 'Whitening Mesotherapy',
        department: 'Skin Rejuvenation',
        cost: 8500,
        duration: '40 min',
        image: 'assets/images/treatments/whitening-mesotherapy.jpg',
        description: 'Micro-infusion of medical antioxidants, vitamins, and hyaluronic acid to revitalize dull, tired skin.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 11,
        name: 'Chemical Peeling',
        department: 'Clinical Dermatology',
        cost: 6500,
        duration: '30 min',
        image: 'assets/images/treatments/chemical-peeling.jpg',
        description: 'Dermatologist-formulated AHA, BHA, or TCA peels calibrated to renew skin surface, clear congestion, and fade marks.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 12,
        name: 'Botox & Dermal Fillers',
        department: 'Injectables',
        cost: 28000,
        duration: '45 min',
        image: 'assets/images/treatments/botox-dermal-fillers.jpg',
        description: 'Natural, conservative medical aesthetics by Dr. Maryum Qazi to soften expression lines and restore facial harmony.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 13,
        name: 'IV Glowing Drips',
        department: 'Skin Rejuvenation',
        cost: 12000,
        duration: '45 min',
        image: 'assets/images/treatments/iv-glowing-drips.jpg',
        description: 'Clinically supervised antioxidant and vitamin infusions supporting skin luminosity and hydration from within.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 14,
        name: 'Eye Booster & Fat-Dissolving Injections',
        department: 'Injectables',
        cost: 15000,
        duration: '40 min',
        image: 'assets/images/treatments/eye-booster-fat-dissolving.jpg',
        description: 'Specialized under-eye rejuvenation for dark circles and fine lines, or targeted contouring injections.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
    ];
  }

  function defaultDoctors() {
    const now = new Date().toISOString();
    return [
      {
        id: 1,
        name: 'Dr. Maryum Qazi',
        department: 'Dermatology & Aesthetics',
        specialization: 'Clinical Dermatologist (PGDIP Ireland) & Aesthetic Physician (AACME / UK)',
        mobile: '0300 0140566',
        visit_fee: 2000,
        status: 'active',
        created_at: now,
      },
    ];
  }

  function defaultProducts() {
    const now = new Date().toISOString();
    return [
      {
        "id": 1,
        "slug": "soleil-defence-sunscreen",
        "name": "Soleil De'fence Sunscreen SPF 50 PA+++",
        "category": "Sun Protection",
        "product_type": "simple",
        "variants": [],
        "size": "50 ml",
        "price": 2360,
        "compare_price": 2950,
        "stock": 25,
        "badge": "Best Seller",
        "image": "assets/images/shop/skintuition/soleil-defence-sunscreen-1.jpg",
        "images": [
          "assets/images/shop/skintuition/soleil-defence-sunscreen-1.jpg",
          "assets/images/shop/skintuition/soleil-defence-sunscreen-2.jpg",
          "assets/images/shop/skintuition/soleil-defence-sunscreen-3.jpg",
          "assets/images/shop/skintuition/soleil-defence-sunscreen-4.jpg",
          "assets/images/shop/skintuition/ceramide-peptide-barrier-repair-cream-4.jpg"
        ],
        "skin_type": "All Skin Types · Acne-Prone Safe",
        "tags": [
          "AcneProneSkin",
          "BlackheadsBeGone",
          "ClearSkinJourney",
          "DullSkinFix",
          "PoreMinimizer",
          "FadeDarkSpots",
          "AntiAcne",
          "SkinTexture",
          "Clear skin journey",
          "Daily sunscreen",
          "Glass skingoals",
          "Healthy skin",
          "Hybrid sunscreen",
          "Lightweight sunscreen",
          "No White cast",
          "Spf 50",
          "Sunscreen",
          "Broad Spectrum",
          "Daily Essentials",
          "Acne-Prone Safe"
        ],
        "short_desc": "Lightweight hybrid broad-spectrum SPF 50 PA+++ sunscreen with Centella Asiatica, Vitamins C & E, and zero white cast.",
        "description": "Your skin's ultimate daily defense. This advanced broad-spectrum hybrid sunscreen combines chemical and mineral UV filters with soothing botanicals (Centella Asiatica, Allantoin, Panthenol) and brightening antioxidants (Vitamin C & E) for fast-absorbing, non-greasy protection with zero white cast.",
        "ingredients": "Zinc Oxide, Titanium Dioxide, Ethylhexyl Methoxycinnamate, Ethylhexyl Salicylate, Bis-Ethylhexyloxyphenol Methoxyphenyl Triazine, Diethylamino Hydroxybenzoyl Hexyl Benzoate, Centella Asiatica, Rhodiola Rosea, Allantoin, Vitamin C (3-O-Ethyl Ascorbic Acid), Vitamin E, Squalane, Panthenol.",
        "how_to_use": "Apply generously 15 minutes before sun exposure. Reapply every 2 hours or after swimming or sweating.",
        "featured": true,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 2,
        "slug": "spotless-glow-serum",
        "name": "Spotless Glow Serum",
        "category": "Serums",
        "product_type": "simple",
        "variants": [],
        "size": "30 ml",
        "price": 1935,
        "compare_price": 2150,
        "stock": 22,
        "badge": "Top Selling",
        "image": "assets/images/shop/skintuition/untitled-21oct-00-48-1.jpg",
        "images": [
          "assets/images/shop/skintuition/untitled-21oct-00-48-1.jpg",
          "assets/images/shop/skintuition/untitled-21oct-00-48-2.jpg",
          "assets/images/shop/skintuition/untitled-21oct-00-48-3.jpg",
          "assets/images/shop/skintuition/ceramide-peptide-barrier-repair-cream-4.jpg"
        ],
        "skin_type": "Oily, Blemish-Prone & Uneven Tone",
        "tags": [
          "antiblemishes",
          "brightens",
          "hydating",
          "Niacinamide",
          "porerefining",
          "Niacinamide 10%",
          "Zinc 1%",
          "Dark Spots",
          "Oil Control",
          "Pore Refining",
          "Glow Essentials"
        ],
        "short_desc": "Niacinamide 10%, Zinc PCA 1%, and Hyaluronic Acid serum to fade dark spots, control oil, and refine pores.",
        "description": "A lightweight, water-based clinical serum combining 10% Niacinamide, 1% Zinc PCA, and Hyaluronic Acid to brighten dull skin, fade post-acne marks, regulate excess sebum, soothe redness, and visibly refine pores without stickiness.",
        "ingredients": "Aqua (Purified Water), Niacinamide (10%), Zinc PCA (1%), Glycerin, Glycosaminoglycans, Camellia Sinensis Leaf Extract (Green Tea), Aloe Barbadensis Leaf Extract, PEG-12 Dimethicone, Phenoxyethanol.",
        "how_to_use": "Apply a few drops to clean skin morning and evening before moisturizer or sunscreen.",
        "featured": true,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 3,
        "slug": "ceramide-peptide-barrier-repair-cream",
        "name": "Ceramide + Peptide Barrier Repair Cream",
        "category": "Barrier Care",
        "product_type": "simple",
        "variants": [],
        "size": "50 ml",
        "price": 1935,
        "compare_price": 2150,
        "stock": 20,
        "badge": "Clinic Choice",
        "image": "assets/images/shop/skintuition/ceramide-peptide-barrier-repair-cream-1.jpg",
        "images": [
          "assets/images/shop/skintuition/ceramide-peptide-barrier-repair-cream-1.jpg",
          "assets/images/shop/skintuition/ceramide-peptide-barrier-repair-cream-2.jpg",
          "assets/images/shop/skintuition/ceramide-peptide-barrier-repair-cream-3.jpg",
          "assets/images/shop/skintuition/ceramide-peptide-barrier-repair-cream-4.jpg"
        ],
        "skin_type": "Sensitive, Dry & Post-Procedure Skin",
        "tags": [
          "Barrier repair cream",
          "Ceramide cream",
          "Ceramide moisturizer",
          "Peptide cream",
          "Skin barrier repair",
          "Barrier Repair",
          "Peptides",
          "Post-Procedure",
          "Sensitive Skin",
          "Daily Essentials"
        ],
        "short_desc": "Clinically inspired ceramide (NP, AP, EOP), peptide, and panthenol cream to restore damaged skin barriers.",
        "description": "Repair, restore, and rebuild. Formulated with ceramides (NP, AP, EOP), cholesterol, phytosphingosine, peptides, niacinamide, and panthenol to calm redness, lock in lasting hydration, and support recovery after peels, lasers, microneedling, or active routines.",
        "ingredients": "Ceramide NP, Ceramide AP, Ceramide EOP, Cholesterol, Phytosphingosine, Palmitoyl Tripeptide-1, Palmitoyl Tetrapeptide-7, Niacinamide, Panthenol, Allantoin, Sodium Hyaluronate, Tocopherol (Vitamin E).",
        "how_to_use": "Apply a small amount onto clean skin morning and night as the final moisturizing step of your routine.",
        "featured": true,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 4,
        "slug": "aura-clarifying-sa-cleanser",
        "name": "Aura Clarifying SA Cleanser",
        "category": "Cleansers",
        "product_type": "simple",
        "variants": [],
        "size": "120 g",
        "price": 2385,
        "compare_price": 2650,
        "stock": 24,
        "badge": "Best Seller",
        "image": "assets/images/shop/skintuition/aura-clarifying-sa-cleanser-1.jpg",
        "images": [
          "assets/images/shop/skintuition/aura-clarifying-sa-cleanser-1.jpg",
          "assets/images/shop/skintuition/aura-clarifying-sa-cleanser-2.jpg",
          "assets/images/shop/skintuition/aura-clarifying-sa-cleanser-3.jpg",
          "assets/images/shop/skintuition/ceramide-peptide-barrier-repair-cream-4.jpg"
        ],
        "skin_type": "Oily, Combination & Acne-Prone Skin",
        "tags": [
          "Salicylic Acid 2%",
          "Acne Care",
          "Deep Pore Cleansing",
          "Blackheads",
          "Oil Control",
          "Daily Essentials"
        ],
        "short_desc": "2% Salicylic Acid gel cleanser with bamboo extract, green tea, amino acids, and antioxidants for clear, balanced skin.",
        "description": "Expertly formulated with 2% salicylic acid, soothing green tea, bamboo extracts, amino acids, and Vitamins C & E. Gently exfoliates, clears blackheads and whiteheads, minimizes pore appearance, and controls excess oil while keeping skin hydrated.",
        "ingredients": "Salicylic Acid (2%), Camellia Sinensis Leaf Extract (Green Tea), Phyllostachys Bambusoides Extract (Bamboo), Red Algae Extract, Amino Acid Complex, Ascorbyl Palmitate (Vitamin C), Tocopheryl Acetate (Vitamin E), Glycerin.",
        "how_to_use": "Wet face, massage a pea-sized amount gently for 1–2 minutes, rinse thoroughly, and follow with moisturizer.",
        "featured": true,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 5,
        "slug": "signature-skincare-set",
        "name": "Signature Skincare Set",
        "category": "Sets & Duos",
        "product_type": "simple",
        "variants": [],
        "size": "4-Piece Set",
        "price": 7920,
        "compare_price": 9900,
        "stock": 15,
        "badge": "Save 20%",
        "image": "assets/images/shop/skintuition/skintuition-signature-set-1.jpg",
        "images": [
          "assets/images/shop/skintuition/skintuition-signature-set-1.jpg"
        ],
        "skin_type": "Acne-Prone, Oily & Sensitive Skin",
        "tags": [
          "Complete Routine",
          "4-Piece Kit",
          "Acne Care",
          "Barrier Care",
          "Glow Essentials",
          "Sets & Duos"
        ],
        "short_desc": "Complete 4-step reset kit: Aura SA Cleanser, Spotless Glow Serum, Ceramide Barrier Cream & Soleil Defense SPF 50.",
        "description": "Clear, repair, protect, and maintain. A complete dermatologist-designed 4-step system containing Aura Clarifying SA Cleanser, Spotless Glow Serum, Ceramide + Peptide Barrier Repair Cream, and Soleil Defense Sunscreen SPF 50 PA+++.",
        "ingredients": "Includes 2% Salicylic Acid Cleanser, 10% Niacinamide + 1% Zinc Serum, Ceramide + Peptide Barrier Cream, and Hybrid SPF 50 PA+++ Sunscreen.",
        "how_to_use": "AM: Cleanser → Serum → Ceramide Cream → Sunscreen. PM: Cleanser → Serum → Ceramide Cream.",
        "featured": true,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 6,
        "slug": "acne-control-trio",
        "name": "Acne Control Trio",
        "category": "Sets & Duos",
        "product_type": "simple",
        "variants": [],
        "size": "3-Piece Set",
        "price": 6590,
        "compare_price": 7750,
        "stock": 16,
        "badge": "Save 15%",
        "image": "assets/images/shop/skintuition/acne-control-trio-1.jpg",
        "images": [
          "assets/images/shop/skintuition/acne-control-trio-1.jpg"
        ],
        "skin_type": "Acne-Prone, Oily & Blemish-Prone",
        "tags": [
          "Acne Control",
          "3-Piece Trio",
          "Oil Control",
          "Clear Skin",
          "Sets & Duos"
        ],
        "short_desc": "3-step dermatologist system: Aura SA Cleanser, Spotless Glow Serum & Soleil Defense SPF 50 PA+++.",
        "description": "A complete 3-step routine to cleanse, treat, and protect acne-prone and sensitive skin. Targets breakouts, excess oil, blackheads, pigmentation, and sun damage without harsh steroids or irritation.",
        "ingredients": "Includes Aura Clarifying SA Cleanser (120 g), Spotless Glow Serum (30 ml), and Soleil Defense Sunscreen SPF 50 PA+++ (50 ml).",
        "how_to_use": "Cleanse with Aura SA Cleanser, apply Spotless Glow Serum, and finish with Soleil Defense Sunscreen every morning.",
        "featured": true,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 7,
        "slug": "glow-duo",
        "name": "Glow Duo",
        "category": "Sets & Duos",
        "product_type": "simple",
        "variants": [],
        "size": "2-Piece Duo",
        "price": 4080,
        "compare_price": 4800,
        "stock": 18,
        "badge": "Save 15%",
        "image": "assets/images/shop/skintuition/untitled-9apr-00-39-1.jpg",
        "images": [
          "assets/images/shop/skintuition/untitled-9apr-00-39-1.jpg"
        ],
        "skin_type": "Oily, Combination & Dull Skin",
        "tags": [
          "AcneProneSkin",
          "BlackheadsBeGone",
          "ClearSkinJourney",
          "DullSkinFix",
          "PoreMinimizer",
          "FadeDarkSpots",
          "AntiAcne",
          "SkinTexture",
          "Glow Duo",
          "Brightening",
          "Acne Care",
          "Pore Minimizer",
          "Sets & Duos"
        ],
        "short_desc": "Clarifying + Glow duo pairing Aura SA Cleanser (2% Salicylic Acid) with Spotless Glow Serum (10% Niacinamide).",
        "description": "Say hello to clear, radiant skin with this two-step bundle designed to tackle acne, blackheads, enlarged pores, and dullness while boosting hydration and brightening uneven tone.",
        "ingredients": "Includes Aura Clarifying SA Cleanser (120 g) and Spotless Glow Serum (30 ml).",
        "how_to_use": "Cleanse with Aura SA Cleanser morning and evening, then apply a few drops of Spotless Glow Serum before moisturizer.",
        "featured": false,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 8,
        "slug": "spf-stock-up-duo",
        "name": "SPF Stock-Up Duo",
        "category": "Sets & Duos",
        "product_type": "simple",
        "variants": [],
        "size": "2 × 50 ml",
        "price": 4690,
        "compare_price": 5900,
        "stock": 18,
        "badge": "Value Duo",
        "image": "assets/images/shop/skintuition/spf-stock-up-duo-1.jpg",
        "images": [
          "assets/images/shop/skintuition/spf-stock-up-duo-1.jpg"
        ],
        "skin_type": "All Skin Types · Acne-Prone Safe",
        "tags": [
          "SPF 50",
          "Sun Protection",
          "Value Duo",
          "No White Cast",
          "Sets & Duos"
        ],
        "short_desc": "Two full-size Soleil Defense SPF 50 PA+++ hybrid sunscreens for uninterrupted daily UV protection and savings.",
        "description": "Stock up on your everyday broad-spectrum defense. Two full-size 50 ml tubes of Soleil Defense Sunscreen SPF 50 PA+++ enriched with Centella Asiatica, Vitamins C & E, squalane, and zero white cast.",
        "ingredients": "2× Soleil Defense Sunscreen SPF 50 PA+++ (50 ml each). Hybrid UVA/UVB filters with Centella, Vitamin C, Vitamin E, Squalane & Panthenol.",
        "how_to_use": "Apply generously 15 minutes before sun exposure and reapply every 2 hours.",
        "featured": false,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 9,
        "slug": "ceramide-duo-pack",
        "name": "Ceramide Duo Pack",
        "category": "Sets & Duos",
        "product_type": "simple",
        "variants": [],
        "size": "2 × 50 ml",
        "price": 3650,
        "compare_price": 4300,
        "stock": 16,
        "badge": "Save 15%",
        "image": "assets/images/shop/skintuition/ceramide-duo-pack-1.jpg",
        "images": [
          "assets/images/shop/skintuition/ceramide-duo-pack-1.jpg"
        ],
        "skin_type": "Sensitive, Dry & Damaged Barrier",
        "tags": [
          "Barrier Care",
          "Ceramide Cream",
          "Value Duo",
          "Post-Procedure",
          "Sets & Duos"
        ],
        "short_desc": "Twin value pack of Ceramide + Peptide Barrier Repair Cream to keep your skin calm, hydrated, and resilient.",
        "description": "Two full-size tubes of our clinically inspired barrier repair moisturizer featuring ceramides (NP, AP, EOP), cholesterol, peptides, niacinamide, and panthenol for sensitive or post-procedure skin.",
        "ingredients": "2× Ceramide + Peptide Barrier Repair Cream (50 ml each).",
        "how_to_use": "Apply a small amount onto clean skin morning and night as your final moisturizing step.",
        "featured": false,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 10,
        "slug": "aura-duo-pack",
        "name": "Aura Duo Pack",
        "category": "Sets & Duos",
        "product_type": "simple",
        "variants": [],
        "size": "2 × 120 g",
        "price": 4490,
        "compare_price": 5300,
        "stock": 16,
        "badge": "Save 15%",
        "image": "assets/images/shop/skintuition/aura-duo-pack-1.jpg",
        "images": [
          "assets/images/shop/skintuition/aura-duo-pack-1.jpg"
        ],
        "skin_type": "Oily, Combination & Acne-Prone Skin",
        "tags": [
          "Acne Care",
          "Salicylic Acid",
          "Value Duo",
          "Cleansers",
          "Sets & Duos"
        ],
        "short_desc": "Twin pack of Aura Clarifying SA Cleanser (2% Salicylic Acid) for consistent daily pore clearing and oil balance.",
        "description": "Two full-size 120 g Aura Clarifying SA Cleansers formulated with 2% salicylic acid, green tea, bamboo extracts, amino acids, and Vitamins C & E to prevent breakouts and blackheads without over-drying.",
        "ingredients": "2× Aura Clarifying SA Cleanser (120 g each).",
        "how_to_use": "Massage a pea-sized amount on wet skin for 1–2 minutes, then rinse and moisturize.",
        "featured": false,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 11,
        "slug": "spotless-glow-bundle",
        "name": "Spotless Glow Bundle",
        "category": "Sets & Duos",
        "product_type": "simple",
        "variants": [],
        "size": "2 × 30 ml",
        "price": 3655,
        "compare_price": 4300,
        "stock": 16,
        "badge": "Save 15%",
        "image": "assets/images/shop/skintuition/untitled-16oct-19-09-1.jpg",
        "images": [
          "assets/images/shop/skintuition/untitled-16oct-19-09-1.jpg"
        ],
        "skin_type": "All Skin Types · Uneven Tone & Oil",
        "tags": [
          "Glow Essentials",
          "Niacinamide 10%",
          "Dark Spots",
          "Bundle",
          "Sets & Duos"
        ],
        "short_desc": "Value bundle of Spotless Glow Serum (10% Niacinamide + 1% Zinc + Hyaluronic Acid) for brighter, clearer skin.",
        "description": "Double up on our bestselling brightening and pore-refining serum. Powered by 10% Niacinamide, 1% Zinc PCA, and Hyaluronic Acid to fade dark spots, control oil, and calm redness.",
        "ingredients": "2× Spotless Glow Serum (30 ml each). Niacinamide (10%), Zinc PCA (1%), Hyaluronic Acid, Green Tea & Aloe Vera extracts.",
        "how_to_use": "Apply a few drops morning and evening before heavier creams.",
        "featured": false,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 12,
        "slug": "soleil-defence-spf-50-travel-mini-10ml",
        "name": "Soleil Defence SPF 50 – Travel Mini",
        "category": "Minis & Travel",
        "product_type": "simple",
        "variants": [],
        "size": "10 ml",
        "price": 390,
        "compare_price": 0,
        "stock": 30,
        "badge": "Travel Mini",
        "image": "assets/images/shop/skintuition/skintuition-soleil-defence-spf-50-travel-1.jpg",
        "images": [
          "assets/images/shop/skintuition/skintuition-soleil-defence-spf-50-travel-1.jpg",
          "assets/images/shop/skintuition/skintuition-soleil-defence-spf-50-travel-2.jpg",
          "assets/images/shop/skintuition/skintuition-soleil-defence-spf-50-travel-3.jpg",
          "assets/images/shop/skintuition/skintuition-soleil-defence-spf-50-travel-4.jpg"
        ],
        "skin_type": "All Skin Types · On-the-Go",
        "tags": [
          "Travel Mini",
          "SPF 50",
          "Sun Protection",
          "Trial Size"
        ],
        "short_desc": "Pocket-sized 10 ml travel tube of our lightweight SPF 50 PA+++ hybrid sunscreen with Centella & Vitamins C & E.",
        "description": "Your favourite sunscreen in a convenient travel-size 10 ml tube. Lightweight, non-greasy, and enriched with Centella Asiatica plus Vitamins C & E—ideal for handbags, airport travel, touch-ups, and first-time trial use.",
        "ingredients": "Hybrid UVA/UVB Filters, Centella Asiatica, Vitamin C, Vitamin E, Squalane, Panthenol.",
        "how_to_use": "Apply evenly 15 minutes before sun exposure and reapply every 2 hours on the go.",
        "featured": false,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 13,
        "slug": "ceramide-peptide-cream-mini",
        "name": "Ceramide + Peptide Cream Mini",
        "category": "Minis & Travel",
        "product_type": "simple",
        "variants": [],
        "size": "Travel Mini",
        "price": 190,
        "compare_price": 0,
        "stock": 30,
        "badge": "Trial Size",
        "image": "assets/images/shop/skintuition/ceramide-peptide-cream-mini-1.jpg",
        "images": [
          "assets/images/shop/skintuition/ceramide-peptide-cream-mini-1.jpg"
        ],
        "skin_type": "Sensitive & Irritation-Prone Skin",
        "tags": [
          "hydating",
          "Barrier repair cream",
          "Ceramide cream",
          "Ceramide moisturizer",
          "Clear skin journey",
          "Healthy skin",
          "Peptide cream",
          "Skin barrier repair",
          "Travel Mini",
          "Barrier Repair",
          "Ceramide",
          "Peptide",
          "Trial Size"
        ],
        "short_desc": "Patch-test & travel mini of our Ceramide + Peptide Barrier Repair Cream formulated for brown skin.",
        "description": "A healthy skin barrier is the foundation of every routine, especially for brown skin prone to irritation and visible marks. Pairs ceramides with peptides to restore and smooth skin—sized to test your skin's response before upgrading to full size.",
        "ingredients": "Ceramide NP, AP, EOP, Cholesterol, Palmitoyl Tripeptide-1, Palmitoyl Tetrapeptide-7, Niacinamide, Panthenol.",
        "how_to_use": "Apply a small amount to clean skin morning and night for 5–7 days to evaluate tolerance.",
        "featured": false,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 14,
        "slug": "spotless-glow-serum-mini",
        "name": "Spotless Glow Serum Mini",
        "category": "Minis & Travel",
        "product_type": "simple",
        "variants": [],
        "size": "Travel Mini",
        "price": 190,
        "compare_price": 0,
        "stock": 30,
        "badge": "Trial Size",
        "image": "assets/images/shop/skintuition/ceramide-peptide-cream-mini-1.jpg",
        "images": [
          "assets/images/shop/skintuition/ceramide-peptide-cream-mini-1.jpg"
        ],
        "skin_type": "Oily, Dark Spots & Uneven Tone",
        "tags": [
          "Travel Mini",
          "Niacinamide",
          "Dark Spots",
          "Trial Size"
        ],
        "short_desc": "Trial mini of Spotless Glow Serum (10% Niacinamide + Zinc) to test before committing to full size.",
        "description": "Dark spots and uneven tone are among the most common concerns in brown skin. Spotless Glow combines 10% niacinamide with zinc to visibly even tone, refine pores, and keep oil in check without harsh shortcuts.",
        "ingredients": "Niacinamide (10%), Zinc PCA (1%), Hyaluronic Acid, Green Tea Extract, Aloe Vera Extract.",
        "how_to_use": "Apply a few drops onto clean skin morning and evening before moisturizer.",
        "featured": false,
        "showOnWeb": true,
        "created_at": now
      },
      {
        "id": 15,
        "slug": "aura-sa-cleanser-mini",
        "name": "Aura SA Cleanser Mini",
        "category": "Minis & Travel",
        "product_type": "simple",
        "variants": [],
        "size": "Travel Mini",
        "price": 190,
        "compare_price": 0,
        "stock": 30,
        "badge": "Trial Size",
        "image": "assets/images/shop/skintuition/ceramide-peptide-cream-mini-1.jpg",
        "images": [
          "assets/images/shop/skintuition/ceramide-peptide-cream-mini-1.jpg"
        ],
        "skin_type": "Oily & Acne-Prone Skin",
        "tags": [
          "AcneProneSkin",
          "BlackheadsBeGone",
          "ClearSkinJourney",
          "DullSkinFix",
          "PoreMinimizer",
          "FadeDarkSpots",
          "AntiAcne",
          "SkinTexture",
          "Travel Mini",
          "Salicylic Acid",
          "Acne Care",
          "Trial Size"
        ],
        "short_desc": "Trial mini of our 2% Salicylic Acid clarifying cleanser that clears pores without stripping skin.",
        "description": "A salicylic acid cleanser that clears out pores and excess oil without leaving skin tight or stripped. Made for brown skin—try this mini size in your routine first, then upgrade to full size when you're sure it's the one.",
        "ingredients": "Salicylic Acid (2%), Green Tea Extract, Bamboo Extract, Amino Acids, Vitamins C & E.",
        "how_to_use": "Massage a small amount on damp skin for 1–2 minutes, then rinse thoroughly.",
        "featured": false,
        "showOnWeb": true,
        "created_at": now
      },
    ];
  }

  function defaultOrders() {
    const today = todayISO();
    const yesterday = offsetDateISO(-1);
    const now = new Date().toISOString();
    return [
      {
        id: 1,
        order_number: 'ORD-2612-101',
        customer_name: 'Sadia Nawaz',
        customer_phone: '0321 8845120',
        email: 'sadia.nawaz@example.com',
        city: 'Wah Cantt',
        address: 'House 14-B, Street 6, New City Phase 2, Wah Cantt',
        notes: 'Call reception before delivery please.',
        items: [
          { product_id: 1, name: "Soleil De'fence Sunscreen SPF 50 PA+++", price: 2360, quantity: 1, image: 'assets/images/shop/skintuition/soleil-defence-sunscreen-1.jpg', size: '50 ml' },
          { product_id: 3, name: 'Vitamin C 15% + Ferulic Radiance Serum', price: 3200, quantity: 1, image: 'assets/images/clinic-care.jpg', size: '30 ml' },
        ],
        subtotal: 5650,
        shipping: 0,
        total: 5650,
        payment_method: 'Online',
        payment_ref: 'JC-894120',
        payment_status: 'paid',
        status: 'confirmed',
        date: today,
        created_at: now,
      },
      {
        id: 2,
        order_number: 'ORD-2612-102',
        customer_name: 'Zainab Waheed',
        customer_phone: '0334 6109245',
        email: '',
        city: 'Islamabad',
        address: 'Apartment 4, Sector F-10/3, Islamabad',
        notes: 'Deliver after 2 PM.',
        items: [
          { product_id: 2, name: 'Barrier Repair Ceramide Moisturizer', price: 2800, quantity: 1, image: 'assets/images/clinic-hero.jpg', size: '50 ml' },
          { product_id: 6, name: 'Post-Laser Centella Soothing Gel', price: 1950, quantity: 1, image: 'assets/images/clinic-suite.jpg', size: '100 ml' },
        ],
        subtotal: 4750,
        shipping: 250,
        total: 5000,
        payment_method: 'COD',
        payment_ref: '',
        payment_status: 'paid',
        status: 'delivered',
        date: yesterday,
        created_at: now,
      },
    ];
  }

  function defaultReviews() {
    const now = Date.now();
    return [
      {
        id: 1,
        name: 'Sadia Nawaz',
        email: 'sadia.nawaz@example.com',
        type: 'product',
        target: "Soleil De'fence Sunscreen SPF 50 PA+++",
        rating: 5,
        comment: 'Zero white cast even in humid Wah Cantt summers. Absorbs cleanly under light makeup and never triggers breakouts.',
        date: offsetDateISO(-2),
        status: 'approved',
        created_at: new Date(now - 2 * 86400000).toISOString(),
      },
      {
        id: 2,
        name: 'Ayesha Tariq',
        email: 'ayesha.tariq@example.com',
        type: 'service',
        target: 'Signature Hydrafacial',
        rating: 5,
        comment: 'My skin looked calm, deeply hydrated, and glowing immediately after the session with Dr. Maryum Qazi. Completely different from salon facials.',
        date: offsetDateISO(-5),
        status: 'approved',
        created_at: new Date(now - 5 * 86400000).toISOString(),
      },
      {
        id: 3,
        name: 'Zainab Waheed',
        email: 'zainab.waheed@example.com',
        type: 'product',
        target: 'Barrier Repair Ceramide Moisturizer',
        rating: 5,
        comment: 'Saved my dry skin after retinoid irritation within a week. Sealed clinic packaging arrived quickly in Islamabad.',
        date: offsetDateISO(-8),
        status: 'approved',
        created_at: new Date(now - 8 * 86400000).toISOString(),
      },
      {
        id: 4,
        name: 'Hina Kamran',
        email: 'hina.kamran@example.com',
        type: 'service',
        target: 'Q-Switch Laser Toning',
        rating: 5,
        comment: 'Very gentle calibration for South Asian skin. After 2 sessions my sun spots and dullness have faded noticeably with zero redness.',
        date: offsetDateISO(-12),
        status: 'approved',
        created_at: new Date(now - 12 * 86400000).toISOString(),
      },
      {
        id: 5,
        name: 'Usman Farooq',
        email: 'usman.farooq@example.com',
        type: 'service',
        target: 'PRP Hair with Microneedling',
        rating: 4,
        comment: 'Clean sterile room and clear guidance from Dr. Maryum Qazi. Shedding has reduced nicely after my first two sessions.',
        date: offsetDateISO(-16),
        status: 'approved',
        created_at: new Date(now - 16 * 86400000).toISOString(),
      },
    ];
  }

  function createSeedState() {
    const today = todayISO();
    const inTwoDays = offsetDateISO(2);
    const now = new Date().toISOString();
    return {
      version: 11,
      updatedAt: now,
      nextIds: {
        patients: 4,
        doctors: 2,
        services: 15,
        appointments: 4,
        sessions: 3,
        products: 16,
        orders: 3,
        invoices: 3,
        employees: 3,
        expenses: 3,
        attendance: 3,
        blogs: 6,
        reviews: 6,
      },
      settings: defaultSettings(),
      doctors: defaultDoctors(),
      services: defaultServices(),
      products: defaultProducts(),
      orders: defaultOrders(),
      blogs: defaultBlogs(),
      reviews: defaultReviews(),
      expense_categories: ['General', 'Rent', 'Utility', 'Salary', 'Supplies', 'Marketing'],
      employee_roles: ['Doctor', 'Receptionist', 'Nurse', 'Laser Technician', 'Manager', 'Accountant'],
      product_categories: ['Sun Protection', 'Serums', 'Barrier Care', 'Cleansers', 'Sets & Duos', 'Minis & Travel'],
      service_departments: ['Clinical Dermatology', 'Laser Treatments', 'Facials & Glow', 'Skin Rejuvenation', 'Hair Restoration', 'Injectables'],
      blog_categories: ['Clinical Dermatology', 'Laser Treatments', 'Facials & Glow', 'Skin & Hair Restoration', 'Barrier & Skincare', 'Injectables'],
      patients: [
        {
          id: 1,
          name: 'Ayesha Tariq',
          age: 28,
          phone: '0321 5541290',
          email: '',
          address: 'New City Phase 2, Wah Cantt',
          blood_group: 'B+',
          weight: 56,
          allergies: 'None reported',
          chronic_diseases: 'None',
          medical_history: 'Mild post-acne pigmentation on cheeks.',
          laser: 'Q-Switch',
          session: 'Session 2',
          created_at: now,
        },
        {
          id: 2,
          name: 'Hina Kamran',
          age: 34,
          phone: '0333 9812045',
          email: '',
          address: 'Lalarukh, Wah Cantt',
          blood_group: 'O+',
          weight: 61,
          allergies: 'None',
          chronic_diseases: 'None',
          medical_history: 'PRP Face with Microneedling maintenance.',
          laser: 'Diode',
          session: 'Session 3',
          created_at: now,
        },
        {
          id: 3,
          name: 'Usman Farooq',
          age: 31,
          phone: '0301 7742319',
          email: '',
          address: 'Basti, Wah Cantt',
          blood_group: 'A+',
          weight: 74,
          allergies: 'None',
          chronic_diseases: 'None',
          medical_history: 'Androgenetic hair thinning — PRP Hair protocol.',
          laser: '',
          session: 'Session 1',
          created_at: now,
        },
      ],
      appointments: [
        {
          id: 1,
          booking_ref: 'AA-1001',
          patient_id: 1,
          patient_name: 'Ayesha Tariq',
          patient_phone: '0321 5541290',
          doctor_id: 1,
          service_name: 'Signature Hydrafacial',
          date: today,
          time: '14:00',
          reminder_date: today,
          reminder_time: '13:30',
          reminder_notified: false,
          reason: 'Signature Hydrafacial — follow-up glow session',
          status: 'confirmed',
          source: 'website',
          created_at: now,
        },
        {
          id: 2,
          booking_ref: 'AA-1002',
          patient_id: 2,
          patient_name: 'Hina Kamran',
          patient_phone: '0333 9812045',
          doctor_id: 1,
          service_name: 'PRP Face with Microneedling',
          date: today,
          time: '16:30',
          reminder_date: today,
          reminder_time: '16:00',
          reminder_notified: false,
          reason: 'PRP Face with Microneedling — Session 3',
          status: 'pending',
          source: 'clinic',
          created_at: now,
        },
        {
          id: 3,
          booking_ref: 'AA-1003',
          patient_id: 3,
          patient_name: 'Usman Farooq',
          patient_phone: '0301 7742319',
          doctor_id: 1,
          service_name: 'PRP Hair with Microneedling',
          date: inTwoDays,
          time: '12:00',
          reminder_date: inTwoDays,
          reminder_time: '11:30',
          reminder_notified: false,
          reason: 'PRP Hair with Microneedling — Session 2',
          status: 'confirmed',
          source: 'website',
          created_at: now,
        },
      ],
      sessions: [
        {
          id: 1,
          patient_id: 1,
          doctor_id: 1,
          date: today,
          service_name: 'Q-Switch Laser Toning',
          description: 'Q-Switch laser toning full face. Mild redness settles in about 2 hours.',
          products: "Soleil De'fence Sunscreen SPF 50 PA+++, Ceramide + Peptide Barrier Repair Cream",
          advices: 'Avoid direct sun for 48 hours. Apply SPF every 3 hours. Pause strong creams for 5 days.',
          diseases: 'Dark spots & uneven tone',
          laser: 'Q-Switch Nd:YAG 1064nm',
          session: 'Session 2 of 4',
          energy: 20,
          created_at: now,
        },
        {
          id: 2,
          patient_id: 2,
          doctor_id: 1,
          date: today,
          service_name: 'PRP Face with Microneedling',
          description: 'PRP Face with Microneedling (1.0mm cheek depth, 0.5mm forehead). Skin handled it well.',
          products: 'Post-Laser Centella Soothing Gel',
          advices: 'No makeup for 24h, skip acids/retinol for 7 days, avoid heavy workouts, wear SPF 50+.',
          diseases: 'Acne scars & rough texture',
          laser: 'Dermapen Microneedling',
          session: 'Session 2 of 3',
          energy: 0,
          created_at: now,
        },
      ],
      invoices: [
        {
          id: 1,
          invoice_number: 'INV-1001',
          patient_id: 1,
          patient_name: 'Ayesha Tariq',
          date: today,
          subtotal: 11450,
          item_discount: 450,
          discount: 0,
          total: 11000,
          payment_method: 'Cash',
          cash_amount: 11000,
          online_amount: 0,
          address: 'New City Phase 2, Wah Cantt',
          status: 'paid',
          items: [
            { type: 'service', ref_id: 5, name: 'Q-Switch Laser Toning', quantity: 1, price: 9000, discount: 450 },
            { type: 'product', ref_id: 1, name: "Soleil De'fence Sunscreen SPF 50 PA+++", quantity: 1, price: 2360, discount: 0 },
          ],
          created_at: now,
        },
        {
          id: 2,
          invoice_number: 'INV-1002',
          patient_id: 2,
          patient_name: 'Hina Kamran',
          date: today,
          subtotal: 14000,
          item_discount: 1000,
          discount: 0,
          total: 13000,
          payment_method: 'Online',
          cash_amount: 0,
          online_amount: 13000,
          address: 'Lalarukh, Wah Cantt',
          status: 'paid',
          items: [
            { type: 'doctor', ref_id: 1, name: 'Dr. Maryum Qazi (Consultation)', quantity: 1, price: 2000, discount: 0 },
            { type: 'service', ref_id: 2, name: 'PRP Face with Microneedling', quantity: 1, price: 12000, discount: 1000 },
          ],
          created_at: now,
        },
      ],
      employees: [
        { id: 1, name: 'Sana Malik', role: 'Receptionist', phone: '0314 5520191', salary: 35000, status: 'active', created_at: now },
        { id: 2, name: 'Nadia Hussain', role: 'Laser Technician', phone: '0315 8821044', salary: 45000, status: 'active', created_at: now },
      ],
      attendance: [
        { id: 1, employee_id: 1, date: today, status: 'Present', created_at: now },
        { id: 2, employee_id: 2, date: today, status: 'Present', created_at: now },
      ],
      expenses: [
        { id: 1, title: 'Medical Consumables & PRP Kits', amount: 18500, category: 'Supplies', date: today, created_at: now },
        { id: 2, title: 'Clinic Electricity & Utility Bill', amount: 14200, category: 'Utility', date: today, created_at: now },
      ],
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          let migrated = false;
          parsed.settings = Object.assign(defaultSettings(), parsed.settings || {});
          parsed.nextIds = Object.assign(
            { patients: 1, doctors: 1, services: 1, appointments: 1, sessions: 1, products: 11, orders: 3, invoices: 1, employees: 1, expenses: 1, attendance: 1, blogs: 6 },
            parsed.nextIds || {}
          );
          ['patients', 'doctors', 'services', 'appointments', 'sessions', 'products', 'invoices', 'employees', 'expenses', 'attendance'].forEach(function (k) {
            if (!Array.isArray(parsed[k])) parsed[k] = [];
          });
          // Seamlessly migrate existing v1 localStorage users by seeding the 5 clinic blog posts once
          if (!Array.isArray(parsed.blogs)) {
            parsed.blogs = defaultBlogs();
            parsed.nextIds.blogs = 6;
            migrated = true;
          }
          // Seamlessly migrate v1/v2 users to full e-commerce skincare catalog (10 products) + orders
          if (!Array.isArray(parsed.orders)) {
            parsed.orders = defaultOrders();
            parsed.nextIds.orders = 3;
            migrated = true;
          }
          if ((parsed.version || 1) < 3) {
            const richDefaults = defaultProducts();
            const existingById = {};
            parsed.products.forEach(function (p) { existingById[Number(p.id)] = p; });
            richDefaults.forEach(function (defProd) {
              const ex = existingById[defProd.id];
              if (!ex) {
                parsed.products.push(defProd);
              } else if (!ex.slug || !ex.image || !ex.short_desc) {
                Object.assign(ex, defProd, {
                  stock: ex.stock !== undefined ? ex.stock : defProd.stock,
                  price: ex.price !== undefined ? ex.price : defProd.price,
                });
              }
            });
            parsed.products.forEach(function (p) {
              if (!p.slug) p.slug = slugify(p.name);
              if (!p.image) p.image = 'assets/images/clinic-care.jpg';
              if (p.showOnWeb === undefined) p.showOnWeb = true;
            });
            parsed.nextIds.products = Math.max(Number(parsed.nextIds.products || 1), parsed.products.length + 1, 11);
            parsed.version = 3;
            migrated = true;
          }
          // Seamlessly upgrade v3 users to v4 multi-image product studio galleries
          if ((parsed.version || 1) < 4) {
            const studioDefaults = defaultProducts();
            const defById = {};
            studioDefaults.forEach(function (d) { defById[d.id] = d; });
            const legacyPaths = ['assets/images/clinic-care.jpg', 'assets/images/clinic-hero.jpg', 'assets/images/clinic-suite.jpg'];
            parsed.products.forEach(function (p) {
              const def = defById[Number(p.id)];
              if (def) {
                // Upgrade untouched legacy placeholder images to dedicated studio product photography
                if (!p.image || legacyPaths.includes(p.image)) {
                  p.image = def.image;
                }
                if (!Array.isArray(p.images) || p.images.length < 2) {
                  p.images = [p.image].concat(def.images.filter(function (img) { return img !== p.image; }));
                }
              } else {
                if (!Array.isArray(p.images) || !p.images.length) {
                  p.images = [p.image || 'assets/images/shop/prod-flatlay.jpg'];
                }
              }
            });
            parsed.version = 4;
            migrated = true;
          }
          // Security migration: upgrade legacy default password to admin12345 if untouched
          if ((parsed.version || 1) < 5) {
            if (!parsed.settings.admin_password || parsed.settings.admin_password === 'aura2026') {
              parsed.settings.admin_password = 'admin12345';
            }
            parsed.version = 5;
            migrated = true;
          }
          // Migration v6: seed clinic/product reviews & clean legacy gender property
          if (!Array.isArray(parsed.reviews)) {
            parsed.reviews = defaultReviews();
            parsed.nextIds.reviews = Math.max(Number(parsed.nextIds.reviews || 1), 6);
            migrated = true;
          }
          if ((parsed.version || 1) < 6) {
            parsed.patients.forEach(function (pt) { if (pt && 'gender' in pt) delete pt.gender; });
            parsed.version = 6;
            migrated = true;
          }
          // Migration v8: replace dummy catalog with live clinic skincare products & remove legacy brand references
          if ((parsed.version || 1) < 8) {
            parsed.products = defaultProducts();
            parsed.product_categories = ['Sun Protection', 'Serums', 'Barrier Care', 'Cleansers', 'Sets & Duos', 'Minis & Travel'];
            parsed.nextIds.products = Math.max(Number(parsed.nextIds.products || 1), 16);
            if (parsed.settings && 'skincareUrl' in parsed.settings) delete parsed.settings.skincareUrl;
            (parsed.reviews || []).forEach(function (r) {
              if (r && typeof r.target === 'string' && /skintuition/i.test(r.target)) {
                r.target = r.target.replace(/^Skintuition\s+/i, '');
              }
            });
            parsed.version = 8;
            migrated = true;
          }
          // Migration v9: remove legacy SKU field from all products
          if ((parsed.version || 1) < 9) {
            (parsed.products || []).forEach(function (prod) { if (prod && 'sku' in prod) delete prod.sku; });
            parsed.version = 9;
            migrated = true;
          }
          // Migration v10: add treatment card image paths to all existing services
          if ((parsed.version || 1) < 10) {
            const defSvcs = defaultServices();
            const imgByName = {};
            const imgById = {};
            defSvcs.forEach(function (ds) {
              imgById[Number(ds.id)] = ds.image;
              imgByName[String(ds.name || '').toLowerCase()] = ds.image;
            });
            (parsed.services || []).forEach(function (sv) {
              if (!sv || sv.image) return;
              sv.image = imgByName[String(sv.name || '').toLowerCase()] || imgById[Number(sv.id)] || 'assets/images/clinic-care.jpg';
            });
            parsed.version = 10;
            migrated = true;
          }
          // Migration v11: add service_name to sessions for per-patient/per-service energy tracking
          if ((parsed.version || 1) < 11) {
            (parsed.sessions || []).forEach(function (ss) {
              if (!ss) return;
              if (!ss.service_name) {
                const l = String(ss.laser || '').toLowerCase();
                if (l.includes('q-switch') || l.includes('toning')) ss.service_name = 'Q-Switch Laser Toning';
                else if (l.includes('dermapen') || l.includes('prp')) ss.service_name = 'PRP Face with Microneedling';
                else if (l.includes('diode') || l.includes('hair removal')) ss.service_name = 'Laser Hair Removal';
                else if (l.includes('carbon') || l.includes('black doll')) ss.service_name = 'Black Doll Facial (Carbon Laser)';
                else ss.service_name = ss.laser || '';
              }
              if (Number(ss.id) === 1 && Number(ss.energy) === 6 && String(ss.laser || '').includes('Q-Switch')) {
                ss.energy = 20;
              }
            });
            parsed.version = 11;
            migrated = true;
          }
          if (!Array.isArray(parsed.expense_categories) || !parsed.expense_categories.length) {
            parsed.expense_categories = ['General', 'Rent', 'Utility', 'Salary', 'Supplies', 'Marketing'];
          }
          if (!Array.isArray(parsed.employee_roles) || !parsed.employee_roles.length) {
            parsed.employee_roles = ['Doctor', 'Receptionist', 'Nurse', 'Laser Technician', 'Manager', 'Accountant'];
          }
          if (!Array.isArray(parsed.product_categories) || !parsed.product_categories.length) {
            parsed.product_categories = ['Sun Protection', 'Serums', 'Barrier Care', 'Cleansers', 'Sets & Duos', 'Minis & Travel'];
            (parsed.products || []).forEach(function (p) { if (p && p.category && !parsed.product_categories.includes(p.category)) parsed.product_categories.push(p.category); });
            migrated = true;
          }
          if (!Array.isArray(parsed.service_departments) || !parsed.service_departments.length) {
            parsed.service_departments = ['Clinical Dermatology', 'Laser Treatments', 'Facials & Glow', 'Skin Rejuvenation', 'Hair Restoration', 'Injectables'];
            (parsed.services || []).forEach(function (s) { if (s && s.department && !parsed.service_departments.includes(s.department)) parsed.service_departments.push(s.department); });
            migrated = true;
          }
          if (!Array.isArray(parsed.blog_categories) || !parsed.blog_categories.length) {
            parsed.blog_categories = ['Clinical Dermatology', 'Laser Treatments', 'Facials & Glow', 'Skin & Hair Restoration', 'Barrier & Skincare', 'Injectables'];
            (parsed.blogs || []).forEach(function (b) { if (b && b.category && !parsed.blog_categories.includes(b.category)) parsed.blog_categories.push(b.category); });
            migrated = true;
          }
          if (migrated) saveState(parsed, true);
          return parsed;
        }
      }
    } catch (e) {
      console.error('ClinicDB load error:', e);
    }
    const seed = createSeedState();
    saveState(seed, true);
    return seed;
  }

  function saveState(state, silent) {
    state.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('ClinicDB save error:', e);
    }
    if (!silent) {
      window.dispatchEvent(new CustomEvent('aa-db-update', { detail: { updatedAt: state.updatedAt } }));
      if (state.settings && state.settings.supabase_url && state.settings.supabase_key) {
        pushToSupabase(state).catch(function () {});
      }
    }
  }

  function nextId(state, key) {
    const existing = state[key] || [];
    const maxExisting = existing.reduce(function (m, item) {
      return Math.max(m, Number(item.id) || 0);
    }, 0);
    const next = Math.max(Number(state.nextIds[key] || 1), maxExisting + 1);
    state.nextIds[key] = next + 1;
    return next;
  }

  // ── Period Filter Helper (supports both past financial ranges & upcoming booking windows) ──
  function matchesPeriod(isoDateStr, period, customRange) {
    if (!period || period === 'All') return true;
    if (!isoDateStr) return false;
    const dStr = String(isoDateStr).slice(0, 10);
    const today = todayISO();
    const now = new Date(today + 'T00:00:00');

    if (period === 'Daily' || period === 'Today') {
      return dStr === today;
    }
    if (period === 'ThisWeek') {
      // Current week window (today through +6 days, or within Monday-Sunday of current week)
      const dayOfWeek = now.getDay(); // 0=Sun..6=Sat
      const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() + mondayOffset);
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      const s = startOfWeek.toISOString().slice(0, 10);
      const e = endOfWeek.toISOString().slice(0, 10);
      return dStr >= s && dStr <= e;
    }
    if (period === 'Weekly' || period === 'Week') {
      const weekAgo = new Date(now);
      weekAgo.setDate(now.getDate() - 7);
      return dStr >= weekAgo.toISOString().slice(0, 10);
    }
    if (period === 'Monthly' || period === 'Month' || period === 'ThisMonth') {
      return dStr.slice(0, 7) === today.slice(0, 7);
    }
    if (period === 'Annual') {
      return dStr.slice(0, 4) === today.slice(0, 4);
    }
    if (period === 'Custom' && customRange && customRange.start && customRange.end) {
      return dStr >= customRange.start && dStr <= customRange.end;
    }
    return true;
  }

  // Build personalized WhatsApp visit reminder link for any appointment
  function buildReminderWhatsAppUrl(appointment) {
    const s = loadState().settings;
    const tmpl = s.reminder_template || defaultSettings().reminder_template;
    const msg = tmpl
      .replace(/\{patient\}/g, appointment.patient_name || 'Patient')
      .replace(/\{clinic\}/g, s.clinicName || 'Aesthetic Aura')
      .replace(/\{subtitle\}/g, s.subtitle || 'By Dr. Maryum Qazi')
      .replace(/\{service\}/g, appointment.service_name || appointment.reason || 'Consultation')
      .replace(/\{date\}/g, formatDateDisplay(appointment.date))
      .replace(/\{time\}/g, formatTime12h(appointment.time))
      .replace(/\{address\}/g, s.shortAddress || s.address || 'New City Phase 2, Wah Cantt')
      .replace(/\{phone\}/g, s.phone || '0300 0140566');

    const waNumber = toWhatsAppPhone(appointment.patient_phone, s.whatsapp);
    return `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`;
  }

  // ── Optional Supabase Cloud Sync ──
  async function pushToSupabase(stateOverride) {
    const state = stateOverride || loadState();
    const url = (state.settings.supabase_url || '').replace(/\/+$/, '');
    const key = state.settings.supabase_key || '';
    if (!url || !key) return { ok: false, error: 'Supabase not configured' };

    const res = await fetch(`${url}/rest/v1/clinic_state?on_conflict=id`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: key,
        Authorization: `Bearer ${key}`,
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        id: 'primary',
        payload: state,
        updated_at: state.updatedAt || new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(function () { return res.statusText; });
      return { ok: false, error: errText || `HTTP ${res.status}` };
    }
    return { ok: true };
  }

  async function pullFromSupabase() {
    const state = loadState();
    const url = (state.settings.supabase_url || '').replace(/\/+$/, '');
    const key = state.settings.supabase_key || '';
    if (!url || !key) return { ok: false, error: 'Supabase not configured' };

    const res = await fetch(`${url}/rest/v1/clinic_state?id=eq.primary&select=payload,updated_at`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
    });
    if (!res.ok) {
      const errText = await res.text().catch(function () { return res.statusText; });
      return { ok: false, error: errText || `HTTP ${res.status}` };
    }
    const rows = await res.json();
    if (!rows || !rows.length || !rows[0].payload) {
      return { ok: false, error: 'No remote backup found yet — try Push to Cloud first.' };
    }
    const remote = rows[0].payload;
    remote.settings = Object.assign(defaultSettings(), remote.settings || {}, {
      supabase_url: state.settings.supabase_url,
      supabase_key: state.settings.supabase_key,
    });
    saveState(remote, true);
    window.dispatchEvent(new CustomEvent('aa-db-update', { detail: { updatedAt: remote.updatedAt, source: 'supabase' } }));
    return { ok: true, updatedAt: rows[0].updated_at };
  }

  // ── Public API ──
  const ClinicDB = {
    STORAGE_KEY,
    escapeHtml,
    formatCurrency,
    todayISO,
    offsetDateISO,
    monthISO,
    formatDateDisplay,
    formatTime12h,
    normalizePhone,
    toWhatsAppPhone,
    slugify,
    estimateReadTime,
    matchesPeriod,
    buildReminderWhatsAppUrl,

    getState: loadState,

    getSettings: function () {
      return loadState().settings;
    },

    updateSettings: function (partial) {
      const state = loadState();
      state.settings = Object.assign({}, state.settings, partial);
      saveState(state);
      return state.settings;
    },

    // ── Blogs ──
    getBlogs: function (publishedOnly) {
      const list = loadState().blogs || [];
      const sorted = list.slice().sort(function (a, b) {
        return String(b.date || '').localeCompare(String(a.date || '')) || (Number(b.id) - Number(a.id));
      });
      return publishedOnly ? sorted.filter(function (b) { return b.status !== 'draft'; }) : sorted;
    },

    getBlogBySlug: function (slug) {
      const clean = String(slug || '').trim().toLowerCase();
      return (loadState().blogs || []).find(function (b) {
        return String(b.slug || '').toLowerCase() === clean || String(b.id) === clean;
      }) || null;
    },

    saveBlog: function (data) {
      const state = loadState();
      if (!Array.isArray(state.blogs)) state.blogs = [];
      const title = String(data.title || '').trim();
      const content = String(data.content || '').trim();
      const excerpt = String(data.excerpt || '').trim() || content.replace(/##\s*/g, '').slice(0, 175) + '...';
      const readTime = String(data.readTime || '').trim() || estimateReadTime(content);

      if (data.id) {
        const idx = state.blogs.findIndex(function (b) { return Number(b.id) === Number(data.id); });
        if (idx >= 0) {
          state.blogs[idx] = Object.assign({}, state.blogs[idx], {
            title: title,
            slug: data.slug ? slugify(data.slug) : state.blogs[idx].slug || slugify(title),
            category: String(data.category || 'Clinical Dermatology').trim(),
            author: String(data.author || 'Dr. Maryum Qazi').trim(),
            date: data.date || state.blogs[idx].date || todayISO(),
            readTime: readTime,
            image: data.image || state.blogs[idx].image || 'assets/images/clinic-care.jpg',
            excerpt: excerpt,
            content: content,
            status: data.status || 'published',
          });
          saveState(state);
          return state.blogs[idx];
        }
      }

      const id = nextId(state, 'blogs');
      let slug = slugify(data.slug || title);
      if (state.blogs.some(function (b) { return b.slug === slug; })) {
        slug = `${slug}-${id}`;
      }
      const record = {
        id: id,
        slug: slug,
        title: title,
        category: String(data.category || 'Clinical Dermatology').trim(),
        author: String(data.author || 'Dr. Maryum Qazi').trim(),
        date: data.date || todayISO(),
        readTime: readTime,
        image: data.image || 'assets/images/clinic-care.jpg',
        excerpt: excerpt,
        content: content,
        status: data.status || 'published',
      };
      state.blogs.unshift(record);
      saveState(state);
      return record;
    },

    deleteBlog: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.blogs = (state.blogs || []).filter(function (b) { return Number(b.id) !== numId; });
      saveState(state);
    },

    // ── Patients ──
    getPatients: function () {
      return loadState().patients;
    },

    getPatientById: function (id) {
      const numId = Number(id);
      return loadState().patients.find(function (p) { return Number(p.id) === numId; }) || null;
    },

    savePatient: function (data) {
      const state = loadState();
      if (data.id) {
        const idx = state.patients.findIndex(function (p) { return Number(p.id) === Number(data.id); });
        if (idx >= 0) {
          const updated = Object.assign({}, state.patients[idx], data, { id: Number(data.id) });
          state.patients[idx] = updated;
          // Keep denormalized patient name/phone synchronized across appointments & invoices
          state.appointments.forEach(function (a) {
            if (Number(a.patient_id) === updated.id) {
              a.patient_name = updated.name;
              a.patient_phone = updated.phone;
            }
          });
          state.invoices.forEach(function (inv) {
            if (Number(inv.patient_id) === updated.id) {
              inv.patient_name = updated.name;
            }
          });
          saveState(state);
          return updated;
        }
      }
      const record = {
        id: nextId(state, 'patients'),
        name: String(data.name || '').trim(),
        age: data.age ? Number(data.age) : '',
        phone: String(data.phone || '').trim(),
        email: String(data.email || '').trim(),
        address: String(data.address || '').trim(),
        blood_group: String(data.blood_group || '').trim(),
        weight: data.weight ? Number(data.weight) : '',
        allergies: String(data.allergies || '').trim(),
        chronic_diseases: String(data.chronic_diseases || '').trim(),
        medical_history: String(data.medical_history || '').trim(),
        laser: String(data.laser || '').trim(),
        session: String(data.session || '').trim(),
        created_at: new Date().toISOString(),
      };
      state.patients.unshift(record);
      saveState(state);
      return record;
    },

    deletePatient: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.patients = state.patients.filter(function (p) { return Number(p.id) !== numId; });
      saveState(state);
    },

    // ── Doctors ──
    getDoctors: function () {
      return loadState().doctors;
    },

    saveDoctor: function (data) {
      const state = loadState();
      if (data.id) {
        const idx = state.doctors.findIndex(function (d) { return Number(d.id) === Number(data.id); });
        if (idx >= 0) {
          state.doctors[idx] = Object.assign({}, state.doctors[idx], data, {
            id: Number(data.id),
            visit_fee: Number(data.visit_fee || 0),
          });
          saveState(state);
          return state.doctors[idx];
        }
      }
      const record = {
        id: nextId(state, 'doctors'),
        name: String(data.name || '').trim(),
        department: String(data.department || 'Dermatology & Aesthetics').trim(),
        specialization: String(data.specialization || '').trim(),
        mobile: String(data.mobile || '').trim(),
        visit_fee: Number(data.visit_fee || 0),
        status: data.status || 'active',
        created_at: new Date().toISOString(),
      };
      state.doctors.unshift(record);
      saveState(state);
      return record;
    },

    deleteDoctor: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.doctors = state.doctors.filter(function (d) { return Number(d.id) !== numId; });
      saveState(state);
    },

    // ── Services ──
    getServices: function (webOnly) {
      const list = loadState().services;
      return webOnly ? list.filter(function (s) { return s.showOnWeb !== false; }) : list;
    },

    saveService: function (data) {
      const state = loadState();
      if (data.id) {
        const idx = state.services.findIndex(function (s) { return Number(s.id) === Number(data.id); });
        if (idx >= 0) {
          state.services[idx] = Object.assign({}, state.services[idx], data, {
            id: Number(data.id),
            cost: Number(data.cost || 0),
          });
          saveState(state);
          return state.services[idx];
        }
      }
      const record = {
        id: nextId(state, 'services'),
        name: String(data.name || '').trim(),
        department: String(data.department || 'Clinical Dermatology').trim(),
        cost: Number(data.cost || 0),
        duration: String(data.duration || '45 min').trim(),
        image: String(data.image || 'assets/images/clinic-care.jpg').trim(),
        description: String(data.description || '').trim(),
        featured: Boolean(data.featured),
        showOnWeb: data.showOnWeb !== false,
        created_at: new Date().toISOString(),
      };
      state.services.unshift(record);
      saveState(state);
      return record;
    },

    deleteService: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.services = state.services.filter(function (s) { return Number(s.id) !== numId; });
      saveState(state);
    },

    // ── Products & E-Commerce Catalog ──
    getProducts: function (webOnly) {
      const list = loadState().products || [];
      return webOnly ? list.filter(function (p) { return p.showOnWeb !== false; }) : list;
    },

    getProductById: function (id) {
      return (loadState().products || []).find(function (p) { return Number(p.id) === Number(id); }) || null;
    },

    getProductBySlug: function (slug) {
      const target = String(slug || '').trim().toLowerCase();
      return (loadState().products || []).find(function (p) {
        return String(p.slug || '').toLowerCase() === target || String(p.id) === target;
      }) || null;
    },

    saveProduct: function (data) {
      const state = loadState();
      const cleanName = String(data.name || '').trim();
      const cleanSlug = String(data.slug || '').trim() || slugify(cleanName);
      const primaryImg = String(data.image || 'assets/images/shop/prod-flatlay.jpg').trim();
      const cleanImages = Array.isArray(data.images) && data.images.length
        ? Array.from(new Set([primaryImg].concat(data.images.map(function (u) { return String(u || '').trim(); }).filter(Boolean))))
        : null;

      // Normalize variable product sizes/prices if enabled
      const isVariable = data.product_type === 'variable' && Array.isArray(data.variants);
      const cleanVariants = isVariable
        ? data.variants
            .map(function (v) {
              return {
                size: String((v && v.size) || '').trim(),
                price: Math.max(0, Number((v && v.price) || 0)),
                compare_price: Math.max(0, Number((v && v.compare_price) || 0)),
                stock: Math.max(0, Number((v && v.stock) || 0)),
              };
            })
            .filter(function (v) { return v.size && v.price > 0; })
        : [];
      const useVariants = isVariable && cleanVariants.length > 0;
      const lowestVar = useVariants
        ? cleanVariants.slice().sort(function (a, b) { return a.price - b.price; })[0]
        : null;
      const derivedPrice = useVariants ? lowestVar.price : Number(data.price || 0);
      const derivedCompare = useVariants ? Number(lowestVar.compare_price || 0) : Number(data.compare_price || 0);
      const derivedStock = useVariants
        ? cleanVariants.reduce(function (s, v) { return s + v.stock; }, 0)
        : Math.max(0, Number(data.stock || 0));
      const derivedSize = useVariants
        ? cleanVariants.map(function (v) { return v.size; }).join(' / ')
        : String(data.size || '30 ml').trim();

      if (data.id) {
        const idx = state.products.findIndex(function (p) { return Number(p.id) === Number(data.id); });
        if (idx >= 0) {
          const prevImages = Array.isArray(state.products[idx].images) ? state.products[idx].images : [state.products[idx].image || primaryImg];
          const mergedImages = cleanImages || Array.from(new Set([primaryImg].concat(prevImages.filter(Boolean))));
          state.products[idx] = Object.assign({}, state.products[idx], data, {
            id: Number(data.id),
            name: cleanName || state.products[idx].name,
            slug: cleanSlug,
            category: String(data.category || state.products[idx].category || 'Skincare').trim(),
            product_type: useVariants ? 'variable' : 'simple',
            variants: useVariants ? cleanVariants : [],
            size: derivedSize,
            price: derivedPrice,
            compare_price: derivedCompare,
            stock: derivedStock,
            image: primaryImg,
            images: mergedImages,
            showOnWeb: data.showOnWeb !== false,
            featured: Boolean(data.featured),
          });
          saveState(state);
          return state.products[idx];
        }
      }
      const id = nextId(state, 'products');
      const record = {
        id: id,
        slug: cleanSlug,
        name: cleanName,
        category: String(data.category || 'Skincare').trim(),
        product_type: useVariants ? 'variable' : 'simple',
        variants: useVariants ? cleanVariants : [],
        size: derivedSize,
        price: derivedPrice,
        compare_price: derivedCompare,
        stock: derivedStock,
        badge: String(data.badge || '').trim(),
        image: primaryImg,
        images: cleanImages || [primaryImg, 'assets/images/shop/prod-flatlay.jpg', 'assets/images/clinic-care.jpg'],
        skin_type: String(data.skin_type || 'All Skin Types').trim(),
        short_desc: String(data.short_desc || '').trim(),
        description: String(data.description || '').trim(),
        ingredients: String(data.ingredients || '').trim(),
        how_to_use: String(data.how_to_use || '').trim(),
        featured: Boolean(data.featured),
        showOnWeb: data.showOnWeb !== false,
        created_at: new Date().toISOString(),
      };
      state.products.unshift(record);
      saveState(state);
      return record;
    },

    deleteProduct: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.products = state.products.filter(function (p) { return Number(p.id) !== numId; });
      saveState(state);
    },

    // ── Shopping Cart Engine (Persisted in localStorage, Supports Variable Sizes) ──
    getCart: function () {
      try {
        const raw = localStorage.getItem(CART_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(arr)) return [];
        const products = loadState().products || [];
        return arr.map(function (entry) {
          const prod = products.find(function (p) { return Number(p.id) === Number(entry.product_id); });
          if (!prod || prod.showOnWeb === false) return null;
          const vSize = String(entry.variant_size || '').trim();
          const hasVars = prod.product_type === 'variable' && Array.isArray(prod.variants) && prod.variants.length > 0;
          const matchedVar = hasVars
            ? (prod.variants.find(function (v) { return v.size === vSize; }) || prod.variants[0])
            : null;
          const unitPrice = matchedVar ? Number(matchedVar.price || 0) : Number(prod.price || 0);
          const maxQty = Math.max(0, Number(matchedVar ? matchedVar.stock : prod.stock || 0));
          const displaySize = matchedVar ? matchedVar.size : (prod.size || '');
          if (maxQty === 0) return null;
          return {
            product_id: prod.id,
            variant_size: matchedVar ? matchedVar.size : '',
            slug: prod.slug,
            name: prod.name,
            category: prod.category,
            size: displaySize,
            price: unitPrice,
            image: prod.image || 'assets/images/shop/prod-flatlay.jpg',
            stock: maxQty,
            quantity: Math.min(Math.max(1, Number(entry.quantity || 1)), maxQty),
          };
        }).filter(Boolean);
      } catch (e) {
        return [];
      }
    },

    saveCart: function (items) {
      const compact = (items || []).map(function (it) {
        return {
          product_id: Number(it.product_id),
          variant_size: String(it.variant_size || '').trim(),
          quantity: Math.max(1, Number(it.quantity || 1)),
        };
      });
      try {
        localStorage.setItem(CART_KEY, JSON.stringify(compact));
      } catch (e) {}
      window.dispatchEvent(new CustomEvent('aa-cart-update', { detail: { count: compact.reduce(function (s, i) { return s + i.quantity; }, 0) } }));
    },

    getCartCount: function () {
      return this.getCart().reduce(function (s, it) { return s + it.quantity; }, 0);
    },

    getCartTotals: function () {
      const items = this.getCart();
      const cfg = loadState().settings || defaultSettings();
      const subtotal = items.reduce(function (s, it) { return s + (it.price * it.quantity); }, 0);
      const threshold = Number(cfg.free_shipping_threshold || 5000);
      const fee = Number(cfg.shipping_fee || 250);
      const shipping = subtotal === 0 ? 0 : (subtotal >= threshold ? 0 : fee);
      return {
        items: items,
        count: items.reduce(function (s, it) { return s + it.quantity; }, 0),
        subtotal: subtotal,
        shipping: shipping,
        freeThreshold: threshold,
        remainingForFree: Math.max(0, threshold - subtotal),
        total: subtotal + shipping,
      };
    },

    addToCart: function (productId, qty, variantSize) {
      const prod = this.getProductById(productId);
      if (!prod || prod.showOnWeb === false) return { ok: false, error: 'Product unavailable' };
      const hasVars = prod.product_type === 'variable' && Array.isArray(prod.variants) && prod.variants.length > 0;
      const vSize = String(variantSize || '').trim();
      const matchedVar = hasVars
        ? (prod.variants.find(function (v) { return v.size === vSize; }) || prod.variants.find(function (v) { return Number(v.stock) > 0; }) || prod.variants[0])
        : null;
      const maxStock = matchedVar ? Number(matchedVar.stock || 0) : Number(prod.stock || 0);
      if (maxStock <= 0) return { ok: false, error: 'Selected size is currently out of stock' };
      const keySize = matchedVar ? matchedVar.size : '';
      const cart = this.getCart();
      const existing = cart.find(function (c) {
        return Number(c.product_id) === Number(prod.id) && String(c.variant_size || '') === keySize;
      });
      const addQty = Math.max(1, Number(qty || 1));
      if (existing) {
        existing.quantity = Math.min(maxStock, existing.quantity + addQty);
      } else {
        cart.push({ product_id: prod.id, variant_size: keySize, quantity: Math.min(maxStock, addQty) });
      }
      this.saveCart(cart);
      return { ok: true, product: prod, variantSize: keySize, count: this.getCartCount() };
    },

    updateCartQty: function (productId, qty, variantSize) {
      const cart = this.getCart();
      const keySize = String(variantSize || '').trim();
      const matches = function (c) {
        return Number(c.product_id) === Number(productId) && (!keySize || String(c.variant_size || '') === keySize);
      };
      const q = Number(qty || 0);
      if (q <= 0) {
        this.saveCart(cart.filter(function (c) { return !matches(c); }));
        return;
      }
      const item = cart.find(matches);
      if (item) {
        item.quantity = Math.min(item.stock, q);
        this.saveCart(cart);
      }
    },

    removeFromCart: function (productId, variantSize) {
      const keySize = String(variantSize || '').trim();
      const cart = this.getCart().filter(function (c) {
        return !(Number(c.product_id) === Number(productId) && (!keySize || String(c.variant_size || '') === keySize));
      });
      this.saveCart(cart);
    },

    clearCart: function () {
      this.saveCart([]);
    },

    // ── Online E-Commerce Orders Engine ──
    getOrders: function () {
      return loadState().orders || [];
    },

    getOrderById: function (id) {
      return (loadState().orders || []).find(function (o) { return Number(o.id) === Number(id); }) || null;
    },

    createOrder: function (payload) {
      const state = loadState();
      if (!Array.isArray(state.orders)) state.orders = [];
      const cfg = state.settings || defaultSettings();
      const requestedItems = Array.isArray(payload.items) && payload.items.length ? payload.items : this.getCart();
      if (!requestedItems.length) throw new Error('Your shopping bag is empty.');

      const orderItems = [];
      requestedItems.forEach(function (it) {
        const prod = state.products.find(function (p) { return Number(p.id) === Number(it.product_id); });
        if (!prod) return;
        const vSize = String(it.variant_size || it.size || '').trim();
        const hasVars = prod.product_type === 'variable' && Array.isArray(prod.variants) && prod.variants.length > 0;
        const matchedVar = hasVars
          ? (prod.variants.find(function (v) { return v.size === vSize; }) || prod.variants[0])
          : null;
        const avail = matchedVar ? Number(matchedVar.stock || 0) : Number(prod.stock || 0);
        const qty = Math.min(Math.max(1, Number(it.quantity || 1)), Math.max(1, avail));
        if (matchedVar) {
          matchedVar.stock = Math.max(0, Number(matchedVar.stock || 0) - qty);
          prod.stock = prod.variants.reduce(function (s, v) { return s + Number(v.stock || 0); }, 0);
        } else {
          prod.stock = Math.max(0, Number(prod.stock || 0) - qty);
        }
        orderItems.push({
          product_id: prod.id,
          variant_size: matchedVar ? matchedVar.size : '',
          name: matchedVar ? `${prod.name} (${matchedVar.size})` : prod.name,
          size: matchedVar ? matchedVar.size : (prod.size || ''),
          price: matchedVar ? Number(matchedVar.price || 0) : Number(prod.price || 0),
          quantity: qty,
          image: prod.image || 'assets/images/shop/prod-flatlay.jpg',
        });
      });

      const subtotal = orderItems.reduce(function (s, i) { return s + (i.price * i.quantity); }, 0);
      const threshold = Number(cfg.free_shipping_threshold || 5000);
      const fee = Number(cfg.shipping_fee || 250);
      const shipping = subtotal >= threshold ? 0 : fee;
      const total = subtotal + shipping;
      const id = nextId(state, 'orders');
      const nowDate = new Date();
      const orderNum = `ORD-${String(nowDate.getFullYear()).slice(-2)}${String(nowDate.getMonth() + 1).padStart(2, '0')}-${100 + id}`;

      const order = {
        id: id,
        order_number: orderNum,
        customer_name: String(payload.customer_name || '').trim(),
        customer_phone: String(payload.customer_phone || '').trim(),
        email: String(payload.email || '').trim(),
        city: String(payload.city || '').trim(),
        address: String(payload.address || '').trim(),
        notes: String(payload.notes || '').trim(),
        items: orderItems,
        subtotal: subtotal,
        shipping: shipping,
        total: total,
        payment_method: payload.payment_method === 'Online' ? 'Online' : 'COD',
        payment_ref: String(payload.payment_ref || '').trim(),
        payment_status: payload.payment_method === 'Online' && payload.payment_ref ? 'paid' : 'pending',
        status: 'pending',
        date: todayISO(),
        created_at: nowDate.toISOString(),
      };

      state.orders.unshift(order);
      saveState(state);
      this.clearCart();
      // Instant cross-tab notification for open Admin portals
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          const ch = new BroadcastChannel('aa_clinic_orders');
          ch.postMessage({ type: 'new_order', order: order });
          ch.close();
        }
      } catch (e) {}
      try {
        window.dispatchEvent(new CustomEvent('aa-new-order', { detail: order }));
      } catch (e) {}
      return order;
    },

    updateOrderStatus: function (id, newStatus) {
      const state = loadState();
      const order = (state.orders || []).find(function (o) { return Number(o.id) === Number(id); });
      if (!order) return null;
      const prev = order.status;
      // Restore stock if moving into cancelled; deduct again if reactivating from cancelled
      if (prev !== 'cancelled' && newStatus === 'cancelled') {
        (order.items || []).forEach(function (it) {
          const prod = state.products.find(function (p) { return Number(p.id) === Number(it.product_id); });
          if (!prod) return;
          if (it.variant_size && Array.isArray(prod.variants)) {
            const mv = prod.variants.find(function (v) { return v.size === it.variant_size; });
            if (mv) mv.stock = Number(mv.stock || 0) + Number(it.quantity || 1);
            prod.stock = prod.variants.reduce(function (s, v) { return s + Number(v.stock || 0); }, 0);
          } else {
            prod.stock = Number(prod.stock || 0) + Number(it.quantity || 1);
          }
        });
      } else if (prev === 'cancelled' && newStatus !== 'cancelled') {
        (order.items || []).forEach(function (it) {
          const prod = state.products.find(function (p) { return Number(p.id) === Number(it.product_id); });
          if (!prod) return;
          if (it.variant_size && Array.isArray(prod.variants)) {
            const mv = prod.variants.find(function (v) { return v.size === it.variant_size; });
            if (mv) mv.stock = Math.max(0, Number(mv.stock || 0) - Number(it.quantity || 1));
            prod.stock = prod.variants.reduce(function (s, v) { return s + Number(v.stock || 0); }, 0);
          } else {
            prod.stock = Math.max(0, Number(prod.stock || 0) - Number(it.quantity || 1));
          }
        });
      }
      order.status = newStatus;
      if (newStatus === 'delivered') order.payment_status = 'paid';
      saveState(state);
      return order;
    },

    toggleOrderPayment: function (id) {
      const state = loadState();
      const order = (state.orders || []).find(function (o) { return Number(o.id) === Number(id); });
      if (order) {
        order.payment_status = order.payment_status === 'paid' ? 'pending' : 'paid';
        saveState(state);
      }
      return order;
    },

    deleteOrder: function (id) {
      const state = loadState();
      const numId = Number(id);
      const target = (state.orders || []).find(function (o) { return Number(o.id) === numId; });
      if (target && target.status !== 'cancelled') {
        (target.items || []).forEach(function (it) {
          const prod = state.products.find(function (p) { return Number(p.id) === Number(it.product_id); });
          if (prod) prod.stock = Number(prod.stock || 0) + Number(it.quantity || 1);
        });
      }
      state.orders = (state.orders || []).filter(function (o) { return Number(o.id) !== numId; });
      saveState(state);
    },

    buildOrderWhatsAppUrl: function (order, forCustomer) {
      const cfg = loadState().settings || defaultSettings();
      const lines = (order.items || []).map(function (it) {
        return `• ${it.name} x${it.quantity} (${formatCurrency(it.price * it.quantity)})`;
      }).join('\n');
      let msg = '';
      if (forCustomer) {
        msg = `Assalam-o-Alaikum ${order.customer_name}! Update from ${cfg.clinicName} (${cfg.subtitle}) regarding your skincare order ${order.order_number}:\nStatus: ${String(order.status || 'pending').toUpperCase()}\n${lines}\nTotal: ${formatCurrency(order.total)} (${order.payment_method})\nDelivery: ${order.address}, ${order.city}. Thank you for choosing Aesthetic Aura!`;
        return `https://wa.me/${toWhatsAppPhone(order.customer_phone, cfg.whatsapp)}?text=${encodeURIComponent(msg)}`;
      }
      msg = `Assalam-o-Alaikum Aesthetic Aura Clinic! I just placed an online skincare order:\nOrder #: ${order.order_number}\nName: ${order.customer_name}\nPhone: ${order.customer_phone}\nCity: ${order.city}\nAddress: ${order.address}\nItems:\n${lines}\nTotal: ${formatCurrency(order.total)} (${order.payment_method}${order.payment_ref ? ' · Ref: ' + order.payment_ref : ''})`;
      return `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(msg)}`;
    },

    getProductSalesSummary: function () {
      const state = loadState();
      const map = {};
      let posRevenue = 0;
      let onlineRevenue = 0;

      (state.invoices || []).filter(function (i) { return i.status === 'paid'; }).forEach(function (inv) {
        (inv.items || []).forEach(function (it) {
          if (it.type === 'product') {
            const net = Math.max(0, (Number(it.price || 0) * Number(it.quantity || 1)) - Number(it.discount || 0));
            posRevenue += net;
            if (!map[it.ref_id]) map[it.ref_id] = { units: 0, revenue: 0 };
            map[it.ref_id].units += Number(it.quantity || 1);
            map[it.ref_id].revenue += net;
          }
        });
      });

      (state.orders || []).filter(function (o) { return o.status !== 'cancelled'; }).forEach(function (ord) {
        (ord.items || []).forEach(function (it) {
          const net = Number(it.price || 0) * Number(it.quantity || 1);
          if (ord.payment_status === 'paid' || ord.status === 'delivered') onlineRevenue += net;
          if (!map[it.product_id]) map[it.product_id] = { units: 0, revenue: 0 };
          map[it.product_id].units += Number(it.quantity || 1);
          map[it.product_id].revenue += net;
        });
      });

      return { byProduct: map, posRevenue: posRevenue, onlineRevenue: onlineRevenue, totalRevenue: posRevenue + onlineRevenue };
    },

    // ── Appointments & Online Patient Booking ──
    getAppointments: function () {
      return loadState().appointments;
    },

    hasSlotConflict: function (date, time, doctorId, ignoreId) {
      return loadState().appointments.some(function (a) {
        if (ignoreId && Number(a.id) === Number(ignoreId)) return false;
        if (a.status === 'cancelled') return false;
        return a.date === date && a.time === time && Number(a.doctor_id) === Number(doctorId);
      });
    },

    markAppointmentReminded: function (id) {
      const state = loadState();
      const item = state.appointments.find(function (a) { return Number(a.id) === Number(id); });
      if (item) {
        item.reminder_notified = true;
        item.reminded_at = new Date().toISOString();
        saveState(state);
      }
      return item;
    },

    saveAppointment: function (data) {
      const state = loadState();
      let patientId = data.patient_id ? Number(data.patient_id) : null;
      let patientName = data.patient_name || '';
      let patientPhone = data.patient_phone || '';

      if (patientId) {
        const p = state.patients.find(function (x) { return Number(x.id) === patientId; });
        if (p) {
          patientName = p.name;
          patientPhone = p.phone;
        }
      }

      if (data.id) {
        const idx = state.appointments.findIndex(function (a) { return Number(a.id) === Number(data.id); });
        if (idx >= 0) {
          state.appointments[idx] = Object.assign({}, state.appointments[idx], data, {
            id: Number(data.id),
            patient_id: patientId,
            patient_name: patientName,
            patient_phone: patientPhone,
            doctor_id: data.doctor_id ? Number(data.doctor_id) : state.appointments[idx].doctor_id,
          });
          saveState(state);
          return state.appointments[idx];
        }
      }

      const id = nextId(state, 'appointments');
      const record = {
        id: id,
        booking_ref: data.booking_ref || `AA-${1000 + id}`,
        patient_id: patientId,
        patient_name: patientName,
        patient_phone: patientPhone,
        doctor_id: data.doctor_id ? Number(data.doctor_id) : (state.doctors[0] ? state.doctors[0].id : 1),
        service_name: String(data.service_name || '').trim(),
        date: data.date || todayISO(),
        time: data.time || '12:00',
        reminder_date: data.reminder_date || data.date || todayISO(),
        reminder_time: data.reminder_time || '11:30',
        reminder_notified: false,
        reason: String(data.reason || data.service_name || 'Consultation').trim(),
        status: data.status || 'pending',
        source: data.source || 'clinic',
        created_at: new Date().toISOString(),
      };
      state.appointments.unshift(record);
      saveState(state);
      return record;
    },

    bookFromWebsite: function (payload) {
      const state = loadState();
      const cleanName = String(payload.name || '').trim();
      const cleanPhone = String(payload.phone || '').trim();
      const normPhone = normalizePhone(cleanPhone);

      let patient = null;
      if (normPhone) {
        patient = state.patients.find(function (p) {
          return normalizePhone(p.phone) === normPhone;
        });
      }
      if (!patient) {
        patient = {
          id: nextId(state, 'patients'),
          name: cleanName,
          age: payload.age ? Number(payload.age) : '',
          phone: cleanPhone,
          email: String(payload.email || '').trim(),
          address: String(payload.address || '').trim(),
          blood_group: '',
          weight: '',
          allergies: '',
          chronic_diseases: '',
          medical_history: payload.notes ? `Web booking note: ${payload.notes}` : '',
          laser: '',
          session: '',
          created_at: new Date().toISOString(),
        };
        state.patients.unshift(patient);
      }

      const appId = nextId(state, 'appointments');
      const bookingRef = `AA-${String(new Date().getFullYear()).slice(-2)}${String(new Date().getMonth() + 1).padStart(2, '0')}-${100 + appId}`;
      const serviceText = String(payload.service || 'Dermatology Consultation').trim();
      const reasonText = payload.notes ? `${serviceText} — ${String(payload.notes).trim()}` : serviceText;

      const appointment = {
        id: appId,
        booking_ref: bookingRef,
        patient_id: patient.id,
        patient_name: patient.name,
        patient_phone: patient.phone,
        doctor_id: payload.doctor_id ? Number(payload.doctor_id) : (state.doctors[0] ? state.doctors[0].id : 1),
        service_name: serviceText,
        date: payload.date || todayISO(),
        time: payload.time || '12:00',
        reminder_date: payload.date || todayISO(),
        reminder_time: payload.time || '11:30',
        reminder_notified: false,
        reason: reasonText,
        status: 'pending',
        source: 'website',
        created_at: new Date().toISOString(),
      };
      state.appointments.unshift(appointment);
      saveState(state);
      return { appointment: appointment, patient: patient };
    },

    updateAppointmentStatus: function (id, status) {
      const state = loadState();
      const numId = Number(id);
      const item = state.appointments.find(function (a) { return Number(a.id) === numId; });
      if (item) {
        item.status = status;
        saveState(state);
      }
      return item;
    },

    deleteAppointment: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.appointments = state.appointments.filter(function (a) { return Number(a.id) !== numId; });
      saveState(state);
    },

    // ── Sessions ──
    getSessions: function () {
      return loadState().sessions;
    },

    saveSession: function (data) {
      const state = loadState();
      const parsedEnergy = (data.energy !== '' && data.energy !== undefined && data.energy !== null) ? Number(data.energy) : 0;
      const cleanEnergy = isNaN(parsedEnergy) ? 0 : parsedEnergy;
      const cleanService = String(data.service_name || '').trim();
      if (data.id) {
        const idx = state.sessions.findIndex(function (s) { return Number(s.id) === Number(data.id); });
        if (idx >= 0) {
          state.sessions[idx] = Object.assign({}, state.sessions[idx], data, {
            id: Number(data.id),
            patient_id: Number(data.patient_id),
            doctor_id: Number(data.doctor_id),
            service_name: cleanService || state.sessions[idx].service_name || String(data.laser || '').trim(),
            energy: cleanEnergy,
          });
          saveState(state);
          return state.sessions[idx];
        }
      }
      const record = {
        id: nextId(state, 'sessions'),
        patient_id: Number(data.patient_id),
        doctor_id: Number(data.doctor_id),
        date: data.date || todayISO(),
        service_name: cleanService || String(data.laser || '').trim(),
        description: String(data.description || '').trim(),
        products: String(data.products || '').trim(),
        advices: String(data.advices || '').trim(),
        diseases: String(data.diseases || '').trim(),
        laser: String(data.laser || '').trim(),
        session: String(data.session || '').trim(),
        energy: cleanEnergy,
        created_at: new Date().toISOString(),
      };
      state.sessions.unshift(record);
      saveState(state);
      return record;
    },

    getLastEnergyForPatient: function (patientId, serviceName) {
      const pid = Number(patientId);
      if (!pid) return null;
      const target = String(serviceName || '').trim().toLowerCase();
      const all = loadState().sessions
        .filter(function (s) { return Number(s.patient_id) === pid; })
        .slice()
        .sort(function (a, b) {
          const byDate = String(b.date || '').localeCompare(String(a.date || ''));
          if (byDate !== 0) return byDate;
          return Number(b.id || 0) - Number(a.id || 0);
        });
      if (!all.length) return null;

      let matches = [];
      if (target) {
        matches = all.filter(function (s) {
          const sName = String(s.service_name || '').trim().toLowerCase();
          const sLaser = String(s.laser || '').trim().toLowerCase();
          return sName === target || sLaser === target || (sName && sName.includes(target)) || (target.includes(sName) && sName.length > 3);
        });
      } else {
        matches = all;
      }
      const withEnergy = matches.filter(function (s) { return Number(s.energy || 0) > 0; });
      const latest = withEnergy[0] || null;
      if (!latest) return { found: false, totalSessions: matches.length, lastEnergy: 0, suggestedNext: 0 };
      const lastE = Number(latest.energy || 0);
      return {
        found: true,
        lastEnergy: lastE,
        suggestedNext: lastE + 5,
        lastDate: latest.date || '',
        lastLaser: latest.laser || '',
        lastService: latest.service_name || latest.laser || 'Treatment',
        lastSessionLabel: latest.session || '',
        totalSessions: matches.length,
        history: withEnergy.slice(0, 6).map(function (s) {
          return { id: s.id, date: s.date, energy: Number(s.energy || 0), session: s.session || '' };
        }),
      };
    },

    getPatientEnergySummary: function (patientId) {
      const pid = Number(patientId);
      if (!pid) return [];
      const sessions = loadState().sessions
        .filter(function (s) { return Number(s.patient_id) === pid; })
        .slice()
        .sort(function (a, b) {
          const byDate = String(b.date || '').localeCompare(String(a.date || ''));
          if (byDate !== 0) return byDate;
          return Number(b.id || 0) - Number(a.id || 0);
        });

      const byService = {};
      const order = [];
      sessions.forEach(function (s) {
        const keyName = String(s.service_name || s.laser || 'Treatment').trim();
        const k = keyName.toLowerCase();
        if (!byService[k]) {
          byService[k] = { service_name: keyName, laser: s.laser || '', sessions: [], last_energy: 0, prev_energy: 0, last_date: s.date || '', last_session: s.session || '' };
          order.push(k);
        }
        byService[k].sessions.push(s);
        if (Number(s.energy || 0) > 0) {
          if (!byService[k].last_energy) {
            byService[k].last_energy = Number(s.energy || 0);
            byService[k].last_date = s.date || byService[k].last_date;
          } else if (!byService[k].prev_energy) {
            byService[k].prev_energy = Number(s.energy || 0);
          }
        }
      });

      return order.map(function (k) {
        const item = byService[k];
        return {
          service_name: item.service_name,
          laser: item.laser,
          count: item.sessions.length,
          last_energy: item.last_energy,
          prev_energy: item.prev_energy,
          suggested_next: item.last_energy > 0 ? item.last_energy + 5 : 0,
          last_date: item.last_date,
          last_session: item.last_session,
        };
      });
    },

    deleteSession: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.sessions = state.sessions.filter(function (s) { return Number(s.id) !== numId; });
      saveState(state);
    },

    // ── Invoices / Billing ──
    getInvoices: function () {
      return loadState().invoices;
    },

    createInvoice: function (data) {
      const state = loadState();
      const id = nextId(state, 'invoices');
      const items = (data.items || []).map(function (it) {
        return {
          type: it.type,
          ref_id: Number(it.ref_id),
          name: String(it.name || ''),
          quantity: Math.max(1, Number(it.quantity || 1)),
          price: Number(it.price || 0),
          discount: Number(it.discount || 0),
        };
      });

      const subtotal = items.reduce(function (sum, it) { return sum + (it.price * it.quantity); }, 0);
      const itemDiscount = items.reduce(function (sum, it) { return sum + (it.discount || 0); }, 0);
      const extraDiscount = Number(data.discount || 0);
      const total = Math.max(0, subtotal - itemDiscount - extraDiscount);

      const method = data.payment_method || 'Cash';
      let cashAmt = 0;
      let onlineAmt = 0;
      if (method === 'Cash') cashAmt = total;
      else if (method === 'Online') onlineAmt = total;
      else {
        cashAmt = Number(data.cash_amount || 0);
        onlineAmt = Number(data.online_amount || 0);
      }

      // Auto-decrement product stock
      items.forEach(function (it) {
        if (it.type === 'product') {
          const prod = state.products.find(function (p) { return Number(p.id) === Number(it.ref_id); });
          if (prod) {
            prod.stock = Math.max(0, Number(prod.stock || 0) - it.quantity);
          }
        }
      });

      let patientName = data.patient_name || 'Walking Customer';
      let address = data.address || '';
      if (data.patient_id) {
        const p = state.patients.find(function (x) { return Number(x.id) === Number(data.patient_id); });
        if (p) {
          patientName = p.name;
          if (!address) address = p.address || '';
        }
      }

      const invoice = {
        id: id,
        invoice_number: `INV-${1000 + id}`,
        patient_id: data.patient_id ? Number(data.patient_id) : null,
        patient_name: patientName,
        date: data.date || todayISO(),
        subtotal: subtotal,
        item_discount: itemDiscount,
        discount: extraDiscount,
        total: total,
        payment_method: method,
        cash_amount: cashAmt,
        online_amount: onlineAmt,
        address: address,
        status: data.status || 'paid',
        items: items,
        created_at: new Date().toISOString(),
      };

      state.invoices.unshift(invoice);
      saveState(state);
      return invoice;
    },

    toggleInvoiceStatus: function (id) {
      const state = loadState();
      const inv = state.invoices.find(function (i) { return Number(i.id) === Number(id); });
      if (inv) {
        inv.status = inv.status === 'paid' ? 'unpaid' : 'paid';
        saveState(state);
      }
      return inv;
    },

    deleteInvoice: function (id) {
      const state = loadState();
      const numId = Number(id);
      const target = state.invoices.find(function (i) { return Number(i.id) === numId; });
      // Restore sold product stock when deleting an invoice
      if (target && Array.isArray(target.items)) {
        target.items.forEach(function (it) {
          if (it.type === 'product') {
            const prod = state.products.find(function (p) { return Number(p.id) === Number(it.ref_id); });
            if (prod) prod.stock = Number(prod.stock || 0) + Number(it.quantity || 1);
          }
        });
      }
      state.invoices = state.invoices.filter(function (i) { return Number(i.id) !== numId; });
      saveState(state);
    },

    // ── Employees, Roles & Attendance ──
    getEmployees: function () {
      return loadState().employees;
    },

    saveEmployee: function (data) {
      const state = loadState();
      if (data.id) {
        const idx = state.employees.findIndex(function (e) { return Number(e.id) === Number(data.id); });
        if (idx >= 0) {
          state.employees[idx] = Object.assign({}, state.employees[idx], data, {
            id: Number(data.id),
            salary: Number(data.salary || 0),
          });
          saveState(state);
          return state.employees[idx];
        }
      }
      const record = {
        id: nextId(state, 'employees'),
        name: String(data.name || '').trim(),
        role: String(data.role || 'Staff').trim(),
        phone: String(data.phone || '').trim(),
        salary: Number(data.salary || 0),
        status: data.status || 'active',
        created_at: new Date().toISOString(),
      };
      state.employees.unshift(record);
      saveState(state);
      return record;
    },

    deleteEmployee: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.employees = state.employees.filter(function (e) { return Number(e.id) !== numId; });
      state.attendance = state.attendance.filter(function (a) { return Number(a.employee_id) !== numId; });
      saveState(state);
    },

    getEmployeeRoles: function () {
      return loadState().employee_roles;
    },

    addEmployeeRole: function (name) {
      const clean = String(name || '').trim();
      if (!clean) return;
      const state = loadState();
      if (!state.employee_roles.includes(clean)) {
        state.employee_roles.push(clean);
        saveState(state);
      }
    },

    deleteEmployeeRole: function (name) {
      const state = loadState();
      state.employee_roles = state.employee_roles.filter(function (r) { return r !== name; });
      saveState(state);
    },

    getAttendance: function () {
      return loadState().attendance;
    },

    markAttendance: function (employeeId, dateStr, status) {
      const state = loadState();
      const eid = Number(employeeId);
      const d = dateStr || todayISO();
      const existing = state.attendance.find(function (a) {
        return Number(a.employee_id) === eid && a.date === d;
      });
      if (existing) {
        existing.status = status;
      } else {
        state.attendance.unshift({
          id: nextId(state, 'attendance'),
          employee_id: eid,
          date: d,
          status: status,
          created_at: new Date().toISOString(),
        });
      }
      saveState(state);
    },

    payEmployeeSalary: function (employeeId, monthStr) {
      const state = loadState();
      const emp = state.employees.find(function (e) { return Number(e.id) === Number(employeeId); });
      if (!emp) return null;
      const targetMonth = monthStr || monthISO();
      const title = `Salary - ${emp.name}`;
      const alreadyPaid = state.expenses.some(function (ex) {
        return ex.category === 'Salary' && ex.title === title && String(ex.date).slice(0, 7) === targetMonth;
      });
      if (alreadyPaid) return null;
      const payDate = targetMonth === monthISO() ? todayISO() : `${targetMonth}-28`;
      const expense = {
        id: nextId(state, 'expenses'),
        title: title,
        amount: Number(emp.salary || 0),
        category: 'Salary',
        date: payDate,
        created_at: new Date().toISOString(),
      };
      state.expenses.unshift(expense);
      saveState(state);
      return expense;
    },

    // ── Expenses & Categories ──
    getExpenses: function () {
      return loadState().expenses;
    },

    saveExpense: function (data) {
      const state = loadState();
      if (data.id) {
        const idx = state.expenses.findIndex(function (e) { return Number(e.id) === Number(data.id); });
        if (idx >= 0) {
          state.expenses[idx] = Object.assign({}, state.expenses[idx], data, {
            id: Number(data.id),
            amount: Number(data.amount || 0),
          });
          saveState(state);
          return state.expenses[idx];
        }
      }
      const record = {
        id: nextId(state, 'expenses'),
        title: String(data.title || '').trim(),
        amount: Number(data.amount || 0),
        category: String(data.category || 'General').trim(),
        date: data.date || todayISO(),
        created_at: new Date().toISOString(),
      };
      state.expenses.unshift(record);
      saveState(state);
      return record;
    },

    deleteExpense: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.expenses = state.expenses.filter(function (e) { return Number(e.id) !== numId; });
      saveState(state);
    },

    getExpenseCategories: function () {
      return loadState().expense_categories;
    },

    addExpenseCategory: function (name) {
      const clean = String(name || '').trim();
      if (!clean) return;
      const state = loadState();
      if (!state.expense_categories.includes(clean)) {
        state.expense_categories.push(clean);
        saveState(state);
      }
    },

    deleteExpenseCategory: function (name) {
      const state = loadState();
      state.expense_categories = state.expense_categories.filter(function (c) { return c !== name; });
      saveState(state);
    },

    // ── Managed Categories API (Products, Services/Treatments, Blogs) ──
    getCategories: function (kind) {
      const state = loadState();
      const cfg = kind === 'service'
        ? { listKey: 'service_departments', itemKey: 'services', field: 'department', fallback: ['Clinical Dermatology', 'Laser Treatments', 'Facials & Glow', 'Skin Rejuvenation', 'Hair Restoration', 'Injectables'] }
        : kind === 'blog'
          ? { listKey: 'blog_categories', itemKey: 'blogs', field: 'category', fallback: ['Clinical Dermatology', 'Laser Treatments', 'Facials & Glow', 'Skin & Hair Restoration', 'Barrier & Skincare', 'Injectables'] }
          : { listKey: 'product_categories', itemKey: 'products', field: 'category', fallback: ['Sun Protection', 'Serums', 'Barrier Care', 'Cleansers', 'Sets & Duos', 'Minis & Travel'] };
      const list = Array.isArray(state[cfg.listKey]) ? state[cfg.listKey].slice() : cfg.fallback.slice();
      (state[cfg.itemKey] || []).forEach(function (item) {
        const v = item && String(item[cfg.field] || '').trim();
        if (v && !list.some(function (x) { return x.toLowerCase() === v.toLowerCase(); })) list.push(v);
      });
      return list;
    },

    countCategoryUsage: function (kind, name) {
      const state = loadState();
      const target = String(name || '').trim().toLowerCase();
      const itemKey = kind === 'service' ? 'services' : (kind === 'blog' ? 'blogs' : 'products');
      const field = kind === 'service' ? 'department' : 'category';
      return (state[itemKey] || []).filter(function (item) {
        return item && String(item[field] || '').trim().toLowerCase() === target;
      }).length;
    },

    addCategory: function (kind, name) {
      const clean = String(name || '').trim();
      if (!clean) return false;
      const state = loadState();
      const listKey = kind === 'service' ? 'service_departments' : (kind === 'blog' ? 'blog_categories' : 'product_categories');
      if (!Array.isArray(state[listKey])) state[listKey] = [];
      if (state[listKey].some(function (x) { return String(x).toLowerCase() === clean.toLowerCase(); })) return false;
      state[listKey].push(clean);
      saveState(state);
      return true;
    },

    renameCategory: function (kind, oldName, newName) {
      const from = String(oldName || '').trim();
      const to = String(newName || '').trim();
      if (!from || !to || from === to) return 0;
      const state = loadState();
      const listKey = kind === 'service' ? 'service_departments' : (kind === 'blog' ? 'blog_categories' : 'product_categories');
      const itemKey = kind === 'service' ? 'services' : (kind === 'blog' ? 'blogs' : 'products');
      const field = kind === 'service' ? 'department' : 'category';
      if (!Array.isArray(state[listKey])) state[listKey] = [];
      const idx = state[listKey].findIndex(function (x) { return String(x).toLowerCase() === from.toLowerCase(); });
      if (idx >= 0) state[listKey][idx] = to;
      else if (!state[listKey].includes(to)) state[listKey].push(to);
      // Remove duplicate if renaming onto an existing label
      const seen = new Set();
      state[listKey] = state[listKey].filter(function (x) {
        const k = String(x).toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      let updated = 0;
      (state[itemKey] || []).forEach(function (item) {
        if (item && String(item[field] || '').trim().toLowerCase() === from.toLowerCase()) {
          item[field] = to;
          updated++;
        }
      });
      saveState(state);
      return updated;
    },

    deleteCategory: function (kind, name) {
      const target = String(name || '').trim().toLowerCase();
      const state = loadState();
      const listKey = kind === 'service' ? 'service_departments' : (kind === 'blog' ? 'blog_categories' : 'product_categories');
      if (!Array.isArray(state[listKey])) state[listKey] = [];
      state[listKey] = state[listKey].filter(function (x) { return String(x).toLowerCase() !== target; });
      saveState(state);
    },

    // ── Backup / Restore / Reset / Cloud Sync ──
    // ── Reviews & Customer Testimonials API ──
    getReviews: function (approvedOnly) {
      const list = (loadState().reviews || []).slice().sort(function (a, b) {
        return String(b.created_at || b.date || '').localeCompare(String(a.created_at || a.date || '')) || (Number(b.id) - Number(a.id));
      });
      return approvedOnly ? list.filter(function (r) { return r.status === 'approved'; }) : list;
    },

    addReview: function (data) {
      const state = loadState();
      if (!Array.isArray(state.reviews)) state.reviews = [];
      const id = nextId(state, 'reviews');
      const rating = Math.max(1, Math.min(5, Number(data.rating || 5)));
      const record = {
        id: id,
        name: String(data.name || 'Verified Patient').trim(),
        email: String(data.email || '').trim().toLowerCase(),
        type: data.type === 'product' ? 'product' : 'service',
        scope: data.scope === 'order' ? 'order' : 'clinic',
        order_number: String(data.order_number || '').trim(),
        target: String(data.target || 'Aesthetic Aura Clinic').trim(),
        rating: rating,
        comment: String(data.comment || '').trim(),
        date: todayISO(),
        status: data.status || 'approved',
        created_at: new Date().toISOString(),
      };
      state.reviews.unshift(record);
      saveState(state);
      return record;
    },

    updateReviewStatus: function (id, status) {
      const state = loadState();
      const rev = (state.reviews || []).find(function (r) { return Number(r.id) === Number(id); });
      if (!rev) return null;
      rev.status = status;
      saveState(state);
      return rev;
    },

    deleteReview: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.reviews = (state.reviews || []).filter(function (r) { return Number(r.id) !== numId; });
      saveState(state);
    },

    // ── Unified Patients & Online Shop Customers Directory ──
    getUnifiedCustomers: function () {
      const state = loadState();
      const patients = state.patients || [];
      const orders = state.orders || [];
      const sessions = state.sessions || [];
      const invoices = state.invoices || [];
      const appointments = state.appointments || [];

      const map = new Map();
      function keyFor(phone, email, name) {
        const cleanP = normalizePhone(phone);
        if (cleanP.length >= 9) return 'p:' + cleanP.slice(-9);
        const cleanE = String(email || '').trim().toLowerCase();
        if (cleanE) return 'e:' + cleanE;
        return 'n:' + String(name || 'guest').trim().toLowerCase();
      }

      patients.forEach(function (p) {
        const k = keyFor(p.phone, p.email, p.name);
        const pSess = sessions.filter(function (s) { return Number(s.patient_id) === Number(p.id); });
        const pApps = appointments.filter(function (a) { return Number(a.patient_id) === Number(p.id); });
        const pInv = invoices.filter(function (i) { return Number(i.patient_id) === Number(p.id); });
        const hasSvc = pSess.length > 0 || pApps.length > 0 || pInv.some(function (i) { return (i.items || []).some(function (it) { return it.type !== 'product'; }); });
        const hasPosProd = pInv.some(function (i) { return (i.items || []).some(function (it) { return it.type === 'product'; }); });
        const spent = pInv.filter(function (i) { return i.status === 'paid'; }).reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
        map.set(k, {
          patient_id: p.id,
          is_patient: true,
          name: p.name,
          phone: p.phone || '',
          email: p.email || '',
          address: p.address || '',
          age: p.age || '',
          blood_group: p.blood_group || '',
          laser: p.laser || '',
          medical_history: p.medical_history || '',
          created_at: p.created_at || '',
          sessions_count: pSess.length,
          apps_count: pApps.length,
          bills_count: pInv.length,
          orders_count: 0,
          bought_services: hasSvc || (!hasPosProd),
          bought_products: hasPosProd,
          total_spent: spent,
          purchased_items: pInv.flatMap(function (i) { return (i.items || []).map(function (it) { return it.name; }); }),
        });
      });

      orders.forEach(function (o) {
        if (o.status === 'cancelled') return;
        const k = keyFor(o.customer_phone, o.email, o.customer_name);
        const orderPaid = o.payment_status === 'paid' || o.status === 'delivered' ? Number(o.total || 0) : 0;
        if (map.has(k)) {
          const ex = map.get(k);
          ex.orders_count += 1;
          ex.bought_products = true;
          ex.total_spent += orderPaid;
          if (!ex.email && o.email) ex.email = o.email;
          if (!ex.address && o.address) ex.address = `${o.address}${o.city ? ', ' + o.city : ''}`;
          ex.purchased_items = ex.purchased_items.concat((o.items || []).map(function (it) { return it.name; }));
        } else {
          map.set(k, {
            patient_id: null,
            is_patient: false,
            name: o.customer_name || 'Online Customer',
            phone: o.customer_phone || '',
            email: o.email || '',
            address: `${o.address || ''}${o.city ? ', ' + o.city : ''}`,
            age: '',
            blood_group: '',
            laser: '',
            medical_history: '',
            created_at: o.created_at || o.date || '',
            sessions_count: 0,
            apps_count: 0,
            bills_count: 0,
            orders_count: 1,
            bought_services: false,
            bought_products: true,
            total_spent: orderPaid,
            purchased_items: (o.items || []).map(function (it) { return it.name; }),
          });
        }
      });

      return Array.from(map.values()).sort(function (a, b) {
        return String(b.created_at || '').localeCompare(String(a.created_at || ''));
      });
    },

    exportBackupJSON: function () {
      return JSON.stringify(loadState(), null, 2);
    },

    importBackupJSON: function (jsonText) {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.patients)) {
        throw new Error('Invalid Aesthetic Aura backup file.');
      }
      saveState(parsed);
      return parsed;
    },

    resetToFreshClinic: function () {
      const currentSettings = loadState().settings;
      const currentBlogs = loadState().blogs || defaultBlogs();
      const fresh = {
        version: 4,
        updatedAt: new Date().toISOString(),
        nextIds: { patients: 1, doctors: 2, services: 15, appointments: 1, sessions: 1, products: 1, orders: 1, invoices: 1, employees: 1, expenses: 1, attendance: 1, blogs: currentBlogs.length + 1 },
        settings: currentSettings,
        doctors: defaultDoctors(),
        services: defaultServices(),
        products: [],
        orders: [],
        blogs: currentBlogs,
        expense_categories: ['General', 'Rent', 'Utility', 'Salary', 'Supplies', 'Marketing'],
        employee_roles: ['Doctor', 'Receptionist', 'Nurse', 'Laser Technician', 'Manager', 'Accountant'],
        patients: [],
        appointments: [],
        sessions: [],
        invoices: [],
        employees: [],
        attendance: [],
        expenses: [],
      };
      saveState(fresh);
      return fresh;
    },

    restoreDemoData: function () {
      const currentSettings = loadState().settings;
      const seed = createSeedState();
      seed.settings = Object.assign(seed.settings, {
        admin_password: currentSettings.admin_password,
        action_password: currentSettings.action_password,
        supabase_url: currentSettings.supabase_url,
        supabase_key: currentSettings.supabase_key,
      });
      saveState(seed);
      return seed;
    },

    pushToSupabase: pushToSupabase,
    pullFromSupabase: pullFromSupabase,
  };

  window.addEventListener('storage', function (ev) {
    if (ev.key === STORAGE_KEY) {
      window.dispatchEvent(new CustomEvent('aa-db-update', { detail: { source: 'storage' } }));
    }
  });

  global.ClinicDB = ClinicDB;
})(window);
