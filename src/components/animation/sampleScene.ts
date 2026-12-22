export const SAMPLE_SCENE = `from manim import *


class Intro(Scene):
    def construct(self):
        square = Square(color=BLUE)
        self.play(Create(square))
        self.play(square.animate.rotate(PI / 2))
        self.wait()
`;
