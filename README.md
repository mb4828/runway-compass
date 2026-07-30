# Runway Compass

Calculates runway bearings for air traffic control (ATC) simulations.

## How to use

1. Enter a runway heading from 0 through 360 in the Runway Heading field.
2. Read the runway bearing labels around the compass in 45-degree increments.
3. Use the green labels to identify the localizer intercept bearings.
4. Hover over the compass to show the bearing under the mouse in Current Heading.
5. Drag the runway marker at the compass edge to set the runway heading visually.
6. Click the wind vane button to rotate the display perspective by 90 degrees.

## Run locally

From this directory, run:

```sh
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) in a browser.

Press `Ctrl+C` to stop the server.
