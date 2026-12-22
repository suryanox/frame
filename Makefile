.PHONY: dev run build check lint test fmt clean corepack rust-analyzer manim icons

# Tools installed with pip or uv end up here.
export PATH := $(HOME)/.local/bin:$(PATH)

run: dev

# Plain `make` sets everything up as needed, then starts the app.
.DEFAULT_GOAL := dev
dev: node_modules icons rust-analyzer manim
	yarn tauri dev

build: node_modules icons
	yarn tauri build

check: lint test
	yarn typecheck

lint: node_modules icons
	yarn lint --max-warnings=0
	cargo clippy --manifest-path src-tauri/Cargo.toml -- -D warnings

test: node_modules icons
	yarn test
	cargo test --manifest-path src-tauri/Cargo.toml

fmt: node_modules
	yarn format
	cargo fmt --manifest-path src-tauri/Cargo.toml

# Yarn 4 comes with Node through corepack.
corepack:
	@corepack enable >/dev/null 2>&1 || true

node_modules: package.json | corepack
	yarn install
	@touch node_modules

icons: app-icon.svg | node_modules
	yarn icons

# Code suggestions in the editor.
rust-analyzer:
	@rust-analyzer --version >/dev/null 2>&1 || rustup component add rust-analyzer

# Animations. This is slow, so it runs in the background while the app starts.
manim:
	@command -v manim >/dev/null 2>&1 || { \
		mkdir -p $(HOME)/.frame; \
		echo "Installing Manim in the background. Log: ~/.frame/setup.log"; \
		( uv tool install manim || pipx install manim || pip3 install --user manim ) \
			>> $(HOME)/.frame/setup.log 2>&1 & \
	}

clean:
	rm -rf node_modules dist src-tauri/target src-tauri/icons
