@@ project | asciicam | Webcam in ASCII art | 180 | mini | python | py-files
@@ summary
Turn photos, and then your live webcam, into moving text in the terminal.
@@ stack
Python, Pillow, OpenCV
@@ skills
Nested loops, lists of lists, working with a library's documentation
@@ body
A picture is only a grid of numbers. Dark means low, bright means high. If you replace each number with a character that looks about as dark, you see the picture again, made of text.

```diagram
= Every step makes the data smaller and simpler, until only text is left.
a: client | Camera frame | 0,0
b: worker | Shrink / to 100 columns | 1,0
c: worker | Grey / 0 to 255 | 2,0
d: file | Character / @ # + . | 3,0
a -> b
b -> c
c -> d
```

## The one line that does it

Order characters from dark to bright, and use the brightness as a position:

```python run
RAMP = " .:-=+*#%@"

def char(brightness):                       # 0 to 255
    return RAMP[brightness * (len(RAMP) - 1) // 255]

print("".join(char(b) for b in range(0, 256, 4)))
```

Characters are about twice as high as they're wide. So use half as many rows, or everybody looks stretched.

[Pillow's documentation](https://pillow.readthedocs.io/en/stable/reference/Image.html) covers opening, `resize` and `convert("L")` for grey.
@@ milestones
## One photo
- [ ] Open a photo with Pillow, make it grey, and shrink it to 100 columns
- [ ] Print one character for each pixel, and correct the height
- [ ] Try three different ramps, and keep the best
> Done when: a friend recognises who's in the picture.

## The live camera
- [ ] Read frames from the webcam with OpenCV (`cv2.VideoCapture(0)`)
- [ ] Draw each frame in the same place: print `\x1b[H` to jump to the top, and don't clear the screen
- [ ] Build the whole frame as one text and print it once. Compare that with printing row by row
- [ ] Show the frames per second, and stop cleanly on Ctrl+C
> Done when: you can wave at yourself without flickering.

## Make it beautiful
- [ ] Add colour with `\x1b[38;2;R;G;Bm`
- [ ] Add options: `--width`, `--ramp`, `--color`
- [ ] Stretch the contrast, so that a dark room still works
- [ ] Record ten seconds for the README
> Done when: someone sees the recording and asks how you did it.
@@ stretch
- Find edges, and draw them with `/ \ | -`
- Save a clip as a text file that plays back in any terminal
- Use NumPy in place of the loops, and measure how much faster it is
@@ judge
- Where does the time go: reading, calculating or printing? Did you measure it?
- What would you change for a screen with 300 columns?
