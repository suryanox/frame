.PHONY: dev build check clean

# Plain `make` runs the first target.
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
