# Cafe Monab

A fictional cafe website created with Codex, built with static HTML, CSS and JavaScript.

The site includes 12 product pages, photo galleries, responsive navigation, a browser-local cart, regional currency display and a reduced-motion-aware logo intro. Products have a 10% listed-price discount; MONAB10 applies an additional 10% to the listed price.

No build step, environment file or API key is required. Serve the repository root with any static web server. For a local preview:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open http://127.0.0.1:8000/index.html. Relative asset paths also support hosting under a repository subdirectory.

This is a demonstration site. Checkout does not process orders or payments, and the account link opens the supplied profile rather than an authentication service. Currency conversion uses fixed reference rates and browser-region settings. Cart contents and order notes stay in the visitor's browser.

Keep credentials, environment files, private keys, local editor settings, caches and backups out of this public repository. The ignore rules help prevent accidental additions; they do not remove files already tracked by Git.
