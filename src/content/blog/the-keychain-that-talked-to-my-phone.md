---
title: "The Keychain That Talked to My Phone"
excerpt: "A 3D-printed NFC keychain from our year-end get-together: why it worked on my phone and not my wife's, how a passive tag hides inside a print, and the small SaaS idea it gave me."
date: "2026-12-20"
readTime: "6 min read"
tags: ["NFC", "3D Printing", "Side Projects", "Entrepreneurship", "SaaS"]
---

![A blue keychain with a database-and-gear icon next to a phone, curved NFC waves between them, under a terminal command reading "nfc read --tag keychain"](/blog/the-keychain-that-talked-to-my-phone/cover.svg)

Last Friday I went to our year-end get-together and came home with a small blue keychain, a lesson in radio frequencies and a business idea I haven't stopped thinking about.

## A word that doesn't translate

In Brazil, every December is the season of the *confraternização*. It's the end-of-year party where coworkers, friends or a team gather to eat, drink, exchange gifts and celebrate the year that's ending. The word carries warmth: it comes from the idea of being brothers together.

When I started writing this post, I almost typed "confraternization". English doesn't really use it that way. The closest word, *fraternization*, usually means getting too friendly with the wrong people: with the enemy in wartime, or a coworker in a way HR won't love. Not exactly the vibe of a Friday party with cake and a gift exchange.

So in English I'll call it what English speakers would: a **get-together**, an **end-of-year party** or a **holiday party**. None of them carries quite the same meaning, but you get the idea.

## The gift

Everyone at the party got a keepsake: a small 3D-printed keychain in royal blue. The front shows a database stack in red, yellow and light blue next to a gear, a nice nod to anyone who works with data. The back has a yellow "broadcast" symbol: a dot with curved waves on both sides. Nice, simple, the kind of thing that ends up on your key ring and stays there.

![Front of the keychain: a database stack in red, yellow and light blue next to a gear, on a royal blue base](/blog/the-keychain-that-talked-to-my-phone/front.jpg)
![Back of the keychain: a yellow NFC broadcast symbol on a royal blue base](/blog/the-keychain-that-talked-to-my-phone/back.jpg)

Then someone mentioned it had NFC inside.

Of course I had to try it. I held my phone against it and it read the tag right away. Back home, my wife tried hers. Nothing. Same keychain, held the same way, no reaction at all.

My first, very unscientific guess was that my phone is 5G and hers isn't. That turned out to be completely wrong. NFC has nothing to do with the cellular network. It's a separate radio, and the likely reasons are much more mundane:

- **No NFC chip at all.** Many entry-level phones still ship without one. If a phone can't do contactless payments, this is usually why.
- **NFC switched off** in the settings.
- **iPhone rules.** Recent iPhones read tags in the background, but only when the screen is unlocked and the tag holds something iOS understands, such as a URL. Older models need an app.
- **The antenna is somewhere else.** On iPhones it's near the top of the back; on most Androids it's in the middle. You have to find the sweet spot.
- **A thick case**, or one with metal or magnets, can block the signal.

## How a piece of plastic talks to a phone

The keychain has no battery. Inside it is a passive NFC tag, usually an NTAG213 or NTAG215 chip with a tiny coil antenna. It's about the size of a coin and thinner than a sticker.

When you bring a phone close, its NFC antenna creates a magnetic field at 13.56 MHz. The tag's coil picks up that field, which powers the chip just long enough for it to answer with whatever was written to it: a URL, a contact card, plain text or Wi-Fi credentials. The range is only a few centimetres, which is a feature, not a bug.

The clever part is getting the tag inside a 3D print. The usual trick goes like this:

1. Model the keychain with a small hollow pocket inside, sized for the tag.
2. In the slicer, add a pause at the layer where the pocket's roof begins.
3. When the printer stops, drop the tag in.
4. Resume. The next layers seal it inside for good.

PLA plastic doesn't block the signal, so the tag reads through it without problems. The colours come from switching filaments during the print: this one uses four (blue, red, yellow and light blue). Small detail, but it's what makes it look like a product and not a prototype.

As a developer, I also like that the tag is rewritable, unless whoever programmed it locked it. With a free app such as NFC Tools, you can read what's inside and write your own link to it.

## From party gift to business idea

It was during the get-together that the question came up: could this be a business? Let me be clear from the start: **for now, it's just an idea.** No printer bought, no customer signed. But I did run the numbers over the weekend.

The raw materials are cheap. A tag, a few grams of filament, a key ring and packaging come to roughly R$ 3–4 per keychain. A decent multi-colour 3D printer costs around R$ 4,000–5,000 in Brazil, and you don't even need one to start: print shops and suppliers of ready-made NFC keychains can handle the physical part.

The catch is that selling single keychains online barely works. Marketplace fees and shipping eat the margin on a R$ 10–15 item, and plenty of sellers already offer something similar. Where it gets interesting is local businesses:

- **Restaurants:** a plate on the table that opens the Google review page with one tap.
- **Salons and clinics:** a keychain that opens WhatsApp to book the next appointment.
- **Hotels:** a Wi-Fi plate in the room, so guests stop calling the front desk.
- **Companies:** branded keychains as year-end gifts. Yes, exactly like the one I got.

### The developer angle

This is the part that got me hooked. If the tag stores the final link, the product is finished the day it ships. If it stores a short link to a server I control, the business owner can change the destination whenever they want: a new menu, a promotion, a different profile. Add scan statistics and a simple dashboard and the keychain becomes the front door of a small **SaaS** with monthly subscriptions.

The physical object is easy to copy. The software and the recurring relationship with the customer are not.

My honest conclusion: as it stands, this is a **side income and a learning lab**, not a full-time business. It depends on in-person sales, and my time is limited. It would only become something bigger if the subscription side grows, or if partners such as agencies and print shops start selling it for me.

## What I took home

I went to a party expecting cake and good conversation, and I got both. I also came back with a reminder I keep relearning after more than 25 years in IT: the most interesting ideas often show up away from the keyboard, in a small object someone took the time to make.

Whether this turns into a business or stays a fun experiment, I'll share what happens here. And if you've ever built something with NFC, or turned a side project into a source of income, I'd love to hear how it went.

Happy holidays, and a great get-together to everyone. Or, as we say in Brazil, *boas festas* and *boa confraternização*.
