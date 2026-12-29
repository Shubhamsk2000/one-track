@@ project | chip8 | Build a game console emulator | 720 | mini | python | py-classes
@@ summary
Write an emulator for CHIP-8 and play Pong, Tetris and Space Invaders from the 1970s on your own virtual machine.
@@ stack
Python, pygame-ce
@@ skills
Bits and bytes, classes, reading a specification, testing against a reference
@@ body
An emulator is a program that pretends to be a computer. It sounds impossible, and yet CHIP-8 has only 35 instructions. After this project, you know what a processor does all day.

```diagram
= The endless cycle of every processor, from CHIP-8 to your laptop.
m: file | Memory / 4,096 bytes | 0,0
f: worker | Fetch / 2 bytes | 1.3,0
d: search | Decode / what is it? | 2.6,0
e: cache | Execute | 2.6,1
s: client | Screen / 64 by 32 | 1.3,1
m -> f
f -> d
d -> e
e -> s: draw
e -> m: jump
```

An instruction is two bytes, written as four hex digits. `6A0F` means "put `0F` into register `A`". You split it with bit operations:

```python run
op = 0x6A0F
kind = op >> 12
x = (op >> 8) & 0xF
nn = op & 0xFF
print(f"kind {kind:X}, register {x:X}, value {nn}")
```

Your guide is [Tobias Langhoff's excellent description](https://tobiasvl.github.io/blog/write-a-chip-8-emulator/). It explains every instruction, and lets you write the code yourself.
@@ milestones
## See the IBM logo
Six instructions are enough for the first picture on the screen.
- [ ] Create memory, registers, the program counter and a 64 by 32 screen
- [ ] Load a ROM file at address `0x200`
- [ ] Write the cycle of fetch, decode and execute
- [ ] Add the instructions `00E0`, `1NNN`, `6XNN`, `7XNN`, `ANNN` and `DXYN`
- [ ] Draw the screen with pygame, ten times larger
> Done when: the IBM logo appears.

## All instructions
- [ ] Add calls and returns, with a stack
- [ ] Add arithmetic, and get the carry flag in `VF` right
- [ ] Write a test for each arithmetic instruction
- [ ] Run the [test ROMs by Timendus](https://github.com/Timendus/chip8-test-suite)
> Done when: the test ROMs for opcodes and flags show only check marks.

## Play
- [ ] Map 16 keys of your keyboard to the console's keypad
- [ ] Count the two timers down 60 times a second, separate from the processor's speed
- [ ] Make a sound while the sound timer runs
- [ ] Find a free game that people share for CHIP-8, and beat it
> Done when: you've lost ten minutes to a game on a machine that you built.
@@ stretch
- A debugger: stop, single steps, and show the registers
- Rewind time by keeping the last 600 states
- Write your own small game in CHIP-8 code
@@ judge
- Can you explain how `DXYN` notices that two things on the screen touch?
- Why must timers and processor run at different speeds?
