@@ project | cityride | A city full of taxis | 480 | mini | systems | sd-nearby
@@ summary
Simulate thousands of cars on a real map, match riders with drivers live, and watch your algorithm save people minutes.
@@ stack
Python or Go, Leaflet, OpenStreetMap, server-sent events
@@ skills
Searching by position, simulation, comparing algorithms fairly
@@ body
You don't need real taxis to build the interesting part of a ride app. You need a city, some cars that drive around, and people who appear at random. Then you can try ideas that a real company would test for months.

```diagram
= The simulation is the world. The matcher is your product. Keep them strictly apart.
w: car | World / cars, riders, clock | 0,0.5
m: worker | Matcher / your algorithm | 1.4,0.5
g: cache | Grid / who is where | 2.8,0
r: file | Results / waiting times | 2.8,1
b: client | Map in the browser | 1.4,1.6
w -> m: requests
m <-> g: near?
m -> r
w --> b: 5 times a second
```

[Leaflet](https://leafletjs.com/) draws the map with a few lines of JavaScript. Draw the cars on a canvas layer. Thousands of separate elements would be slow.

> For the map pictures, follow the rules of the provider, and show the credit line for OpenStreetMap.

## Compare fairly

An algorithm that looks better may only have been lucky. Use the **same** random numbers for both (`random.Random(42)`), run each with 20 different seeds, and compare the average and the p95 of the waiting times.
@@ milestones
## A living city
- [ ] Choose a part of your city, and let 500 cars drive to random goals
- [ ] Move them in fixed time steps, independent of real time
- [ ] Show them on the map with server-sent events, five times a second
> Done when: you can watch it for a minute and enjoy it.

## Riders
- [ ] Let riders appear at random, more often in the centre
- [ ] Give each one the nearest free car, first by checking **all** cars
- [ ] Then use a grid, and compare the time with 100, 1,000 and 10,000 cars
- [ ] Show waiting riders and the average waiting time
> Done when: a chart shows how both ways behave with more cars.

## Be clever
- [ ] Collect requests for two seconds and match them together, so that the **total** waiting time is smallest
- [ ] Send idle cars to places where many riders are expected
- [ ] Compare all variants with 20 seeds
> Done when: you can say "this saves 40 seconds on average", and show how you know.
@@ stretch
- Real streets in place of straight lines, with OSMnx
- Shared rides: two riders in one car
- A rush hour, a closed bridge, or a concert that ends
@@ judge
- Which rider is worst off with your algorithm? Is that fair?
- What's unrealistic about your simulation, and does it change the result?
