.PHONY: dev run build check clean

run: dev

# Plain `make` (or `make run`) starts the app.
.DEFAULT_GOAL := dev
dev: node_modules src-tauri/icons/icon.png
	yarn tauri dev

build: node_modules src-tauri/icons/icon.png
	yarn tauri build

node_modules: package.json
	yarn install
	@touch node_modules

src-tauri/icons/icon.png: app-icon.svg | node_modules
	yarn icons
	@touch $@

check: node_modules
	yarn typecheck

clean:
	rm -rf node_modules dist src-tauri/target src-tauri/icons
