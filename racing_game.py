"""A small, dependency-free top-down racing game built with Tkinter."""

import random
import tkinter as tk


WIDTH, HEIGHT = 560, 760
ROAD_LEFT, ROAD_RIGHT = 90, 470
LANES = [145, 240, 335, 430]
PLAYER_Y = 620


class RacingGame:
    def __init__(self, root):
        self.root = root
        self.root.title("Neon Run — Python Racing Game")
        self.root.resizable(False, False)
        self.canvas = tk.Canvas(root, width=WIDTH, height=HEIGHT, bg="#10251e",
                                highlightthickness=0)
        self.canvas.pack()
        self.start_button = tk.Button(
            root, text="START RACE", command=self.start_race,
            font=("Segoe UI", 13, "bold"), bg="#fbd36b", fg="#111a20",
            activebackground="#ffe49a", relief="flat", padx=24, pady=10,
            cursor="hand2",
        )
        self.left_button = tk.Button(
            root, text="◀", font=("Segoe UI", 24, "bold"),
            bg="#182832", fg="#ffffff", activebackground="#2b4654",
            activeforeground="#ffffff", relief="flat", cursor="hand2",
        )
        self.right_button = tk.Button(
            root, text="▶", font=("Segoe UI", 24, "bold"),
            bg="#182832", fg="#ffffff", activebackground="#2b4654",
            activeforeground="#ffffff", relief="flat", cursor="hand2",
        )
        self.left_button.bind("<ButtonPress-1>", lambda event: self.keys.add("left"))
        self.left_button.bind("<ButtonRelease-1>", lambda event: self.keys.discard("left"))
        self.right_button.bind("<ButtonPress-1>", lambda event: self.keys.add("right"))
        self.right_button.bind("<ButtonRelease-1>", lambda event: self.keys.discard("right"))
        self.keys = set()
        self.root.bind("<KeyPress>", self.key_down)
        self.root.bind("<KeyRelease>", self.key_up)
        self.root.bind("<space>", self.restart)
        self.reset()
        self.tick()

    def reset(self, *_):
        self.player_x = WIDTH / 2
        self.traffic = []
        self.distance = 0
        self.speed = 6
        self.spawn_timer = 0
        self.road_offset = 0
        self.game_over = False
        self.started = False
        self.draw()

    def start_race(self):
        self.reset()
        self.started = True
        self.draw()

    def restart(self, event=None):
        if self.game_over:
            self.start_race()

    def key_down(self, event):
        self.keys.add(event.keysym.lower())

    def key_up(self, event):
        self.keys.discard(event.keysym.lower())

    @staticmethod
    def rounded_car(canvas, x, y, color, player=False):
        # Shadow, body, cabin, wheels and lights give each car a readable shape.
        canvas.create_oval(x - 25, y + 28, x + 25, y + 39, fill="#08110f", outline="")
        canvas.create_rectangle(x - 26, y - 23, x - 18, y + 24, fill="#101416", outline="")
        canvas.create_rectangle(x + 18, y - 23, x + 26, y + 24, fill="#101416", outline="")
        canvas.create_polygon(x - 17, y - 31, x + 17, y - 31, x + 23, y - 20,
                              x + 23, y + 24, x + 15, y + 31, x - 15, y + 31,
                              x - 23, y + 24, x - 23, y - 20,
                              fill=color, outline="#ffffff", width=1)
        canvas.create_polygon(x - 14, y - 13, x + 14, y - 13, x + 11, y + 5,
                              x - 11, y + 5, fill="#a9dce5", outline="#eaffff", width=1)
        canvas.create_polygon(x - 11, y + 9, x + 11, y + 9, x + 14, y + 21,
                              x - 14, y + 21, fill="#163442", outline="")
        if player:
            canvas.create_rectangle(x - 17, y - 28, x - 9, y - 24, fill="#fff4a3", outline="")
            canvas.create_rectangle(x + 9, y - 28, x + 17, y - 24, fill="#fff4a3", outline="")
            canvas.create_rectangle(x - 17, y + 25, x - 9, y + 29, fill="#ff4259", outline="")
            canvas.create_rectangle(x + 9, y + 25, x + 17, y + 29, fill="#ff4259", outline="")
        else:
            canvas.create_rectangle(x - 17, y - 28, x - 9, y - 24, fill="#ff4259", outline="")
            canvas.create_rectangle(x + 9, y - 28, x + 17, y - 24, fill="#ff4259", outline="")

    def tick(self):
        if self.started and not self.game_over:
            if "left" in self.keys or "a" in self.keys:
                self.player_x -= 7
            if "right" in self.keys or "d" in self.keys:
                self.player_x += 7
            self.player_x = max(ROAD_LEFT + 28, min(ROAD_RIGHT - 28, self.player_x))
            self.distance += 1
            # Increase smoothly over time, up to 13 (rather than in sudden jumps).
            self.speed = min(13, 6 + self.distance * 0.003)
            self.road_offset = (self.road_offset + self.speed) % 80
            self.spawn_timer += 1
            if self.spawn_timer >= max(25, 55 - self.speed * 2):
                self.spawn_timer = 0
                lane = random.choice(LANES)
                if all(abs(car[0] - lane) > 1 or car[1] > 185 for car in self.traffic):
                    self.traffic.append([lane, -65, random.choice(["#f6a43b", "#bd78f2", "#46c6b2", "#ef6274"])])
            for car in self.traffic:
                car[1] += self.speed
                if abs(car[0] - self.player_x) < 39 and abs(car[1] - PLAYER_Y) < 50:
                    self.game_over = True
            self.traffic = [car for car in self.traffic if car[1] < HEIGHT + 70]
        self.draw()
        self.root.after(16, self.tick)

    def draw(self):
        c = self.canvas
        c.delete("all")
        c.create_rectangle(0, 0, WIDTH, HEIGHT, fill="#173c2a", outline="")
        # Grass details scroll against the road to create a sense of speed.
        for y in range(-80, HEIGHT + 80, 80):
            yy = y + self.road_offset
            c.create_oval(22, yy, 42, yy + 9, fill="#24573a", outline="")
            c.create_oval(510, yy + 28, 535, yy + 38, fill="#24573a", outline="")
        c.create_rectangle(ROAD_LEFT, 0, ROAD_RIGHT, HEIGHT, fill="#30383d", outline="")
        c.create_rectangle(ROAD_LEFT, 0, ROAD_LEFT + 9, HEIGHT, fill="#e7e4d8", outline="")
        c.create_rectangle(ROAD_RIGHT - 9, 0, ROAD_RIGHT, HEIGHT, fill="#e7e4d8", outline="")
        # Red and white curb blocks.
        for y in range(-40, HEIGHT + 40, 40):
            yy = (y + self.road_offset) % (HEIGHT + 40) - 20
            color = "#e84c55" if (y // 40) % 2 else "#f5f1df"
            c.create_rectangle(ROAD_LEFT - 9, yy, ROAD_LEFT, yy + 20, fill=color, outline="")
            c.create_rectangle(ROAD_RIGHT, yy, ROAD_RIGHT + 9, yy + 20, fill=color, outline="")
        for divider_x in (192, 287, 382):
            for y in range(-80, HEIGHT + 80, 80):
                yy = y + self.road_offset
                c.create_rectangle(divider_x - 2, yy, divider_x + 2, yy + 39,
                                   fill="#d4d5ca", outline="")
        # HUD
        c.create_rectangle(0, 0, WIDTH, 78, fill="#111a20", outline="")
        c.create_text(25, 25, text="NEON RUN", anchor="w", fill="#f4f5ed",
                      font=("Segoe UI", 17, "bold"))
        c.create_text(25, 54, text="ARROW KEYS / A D  |  SPACE TO RESTART",
                      anchor="w", fill="#9eafb0", font=("Segoe UI", 8, "bold"))
        c.create_text(WIDTH - 24, 25, text=f"{self.distance // 10:05d} m",
                      anchor="e", fill="#fbd36b", font=("Segoe UI", 17, "bold"))
        c.create_text(WIDTH - 24, 53, text=f"SPEED  {int(self.speed * 18):03d} km/h",
                      anchor="e", fill="#9eafb0", font=("Segoe UI", 9, "bold"))
        for x, y, color in self.traffic:
            self.rounded_car(c, x, y, color)
        self.rounded_car(c, self.player_x, PLAYER_Y, "#38a8ff", player=True)
        if self.game_over:
            c.create_rectangle(0, 0, WIDTH, HEIGHT, fill="#071015", stipple="gray50", outline="")
            c.create_text(WIDTH / 2, 310, text="RACE OVER", fill="#ffffff",
                          font=("Segoe UI", 34, "bold"))
            c.create_text(WIDTH / 2, 365, text=f"DISTANCE  {self.distance // 10} m",
                          fill="#fbd36b", font=("Segoe UI", 15, "bold"))
            c.create_text(WIDTH / 2, 420, text="Press SPACE to race again",
                          fill="#c5d1d2", font=("Segoe UI", 12))
            self.start_button.config(text="RACE AGAIN")
            self.start_button.place(x=WIDTH / 2, y=490, anchor="center")
        elif not self.started:
            c.create_rectangle(0, 78, WIDTH, HEIGHT, fill="#071015", stipple="gray50", outline="")
            c.create_text(WIDTH / 2, 300, text="NEON RUN", fill="#ffffff",
                          font=("Segoe UI", 36, "bold"))
            c.create_text(WIDTH / 2, 355, text="Dodge traffic. See how far you can go.",
                          fill="#c5d1d2", font=("Segoe UI", 13))
            c.create_text(WIDTH / 2, 395, text="Your speed will gradually increase",
                          fill="#fbd36b", font=("Segoe UI", 12, "bold"))
            self.start_button.config(text="START RACE")
            self.start_button.place(x=WIDTH / 2, y=470, anchor="center")
        else:
            self.start_button.place_forget()
        if self.started and not self.game_over:
            self.left_button.place(x=145, y=710, anchor="center", width=100, height=70)
            self.right_button.place(x=415, y=710, anchor="center", width=100, height=70)
        else:
            self.left_button.place_forget()
            self.right_button.place_forget()


if __name__ == "__main__":
    window = tk.Tk()
    RacingGame(window)
    window.mainloop()
