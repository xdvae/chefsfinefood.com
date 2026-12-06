THE CHEF FINE FOOD CATERERS - chefsfinefood.com
================================================

PUBLISH
-------
Upload EVERYTHING inside this folder (not the folder itself) to your hosting:
 - Hostinger / GoDaddy / cPanel: upload to public_html (include the hidden .htaccess file)
 - Netlify: drag this folder onto app.netlify.com/drop, then connect chefsfinefood.com
 - Cloudflare Pages / Vercel / GitHub Pages also work (static site, no build step)
To preview on your computer, just open index.html.

AFTER GOING LIVE (most important for Google)
--------------------------------------------
1. Google Search Console: add chefsfinefood.com and submit https://chefsfinefood.com/sitemap.xml
2. Google Business Profile: create/verify "The Chef Fine Food Caterers" in Jammu and add
   the website link. This is the #1 thing for ranking in "caterers near me" searches.
3. Ask happy clients for Google reviews.

REPLACE BEFORE LAUNCH
---------------------
 - Testimonials: the 4 reviews are SAMPLES. Replace with real client reviews
   (search the HTML for "SAMPLE TESTIMONIALS"), or remove them.
 - Stats (10+ years, 300+ events, 50+ team, 25,000+ guests): confirm they are accurate.
 - Address is set everywhere: Sector 3, Channi Himmat, near Surya Chowk, Jammu 180015.
   Map pin coordinates are approximate - for exact ones, open Google Maps, right-click
   the office and send me the two numbers.
 - Use EXACTLY the same name, address and phone on your Google Business Profile, Justdial
   and Instagram bio as on the site (Google matches them for local ranking).
 - Opening hours: currently Mon-Sun 9 AM - 9 PM.
 - Social links: footer Instagram goes to @shreeshyamcaterer; Facebook / YouTube still "#".
 - About page team cards: generic roles - swap in real names and photos.

PHOTOS & VIDEOS
---------------
Photos are free Unsplash stock images loaded from images.unsplash.com.
To use your own: put photos in assets/images/ and change the img src in the HTML
(also remove the srcset="..." attribute on that image). Keep the alt text descriptive,
e.g. alt="Floral mandap décor at a wedding in Jammu" - this helps Google Images.
Videos: see assets/video/PUT-VIDEOS-HERE.txt

ENQUIRIES + DASHBOARD
---------------------
Every form enquiry is saved in a free Supabase database (project "chefsfinefood", Mumbai region).
Dashboard: https://chefsfinefood.com/admin/  (password set by Claude - change it any time on request)
"Send on WhatsApp" also opens WhatsApp. If the database can't be reached, visitors are sent to WhatsApp.
Free Supabase projects pause after 7 days with no activity; every visit to a page with a form keeps it awake.
Deleted enquiries are never lost: a copy goes to private.enquiries_deleted in Supabase first.
New-enquiry alerts: WhatsApp (CallMeBot) and/or email (Resend) are wired in the database
(private.notify_config). They switch on once the number + key / email + key are filled in.

WHAT'S INCLUDED FOR SEO
-----------------------
 - 15 pages, each with its own title, meta description, H1 and canonical URL
 - A separate page per service targeting "... in Jammu" searches
 - Schema.org data: LocalBusiness, Services, FAQ, Menu, Breadcrumbs, Gallery
 - Open Graph / WhatsApp / Facebook share image (assets/images/og-image.jpg)
 - sitemap.xml, robots.txt, 404 page, web manifest, favicons
 - .htaccess: HTTPS + non-www redirects, compression, caching
 - Lazy-loaded responsive images, mobile-friendly layout, accessible markup

SHREE SHYAM CATERERS (pure veg & vegan unit)
--------------------------------------------
 - Page: /shree-shyam-caterers/  (also linked from About, Home, menu, footer)
 - Phone shown for Shree Shyam: +91 90556 05000 (taken from the reel end cards)
 - Create a separate Google Business Profile for Shree Shyam Caterers too - it can
   rank for "pure veg caterers in Jammu" searches on its own.

REELS
-----
 - assets/video/reel-1.mp4 ... reel-6.mp4 with posters in assets/images/reel-N.jpg
 - reel-6 was trimmed to remove an end card showing a Panipat address/number.
