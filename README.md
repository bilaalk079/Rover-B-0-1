# Rover B-0-1

B-0-1 is a four-wheel rover built around an ESP32. It drives itself, steering around
obstacles with an ultrasonic sensor mounted on a servo, and can be taken over at any time
from a phone app over its own Wi-Fi network.

![The B-0-1 rover](images/main.jpg)

A video of the rover in action is coming soon.

Everything needed to rebuild it is in this repository: the firmware, the mobile app, and
the CAD files for the body.

| Folder | What it holds |
| --- | --- |
| [`firmware/`](firmware) | The ESP32 sketch (`b-0-1.ino`) |
| [`B-0-1 mobile app/`](B-0-1%20mobile%20app) | The Android controller app (Expo / React Native) |
| [`CAD files/`](CAD%20files) | Chassis, container and sensor mount, plus the component models used in the assembly |
| [`images/`](images) | Photos of the rover and the build |

## How it works

The ESP32 starts its own Wi-Fi access point and a small HTTP server. The rover has two
modes:

- **Automatic** (the default at power-on): the rover scans ahead, to the left and to the
  right, drives forward while the way is clear, and turns towards the side with more room
  when it is blocked. If every direction is blocked it reverses and scans again. It runs
  this way with nobody connected.
- **Manual**: the phone app drives the rover with a hold-to-drive D-pad. The app sends the
  held direction five times a second, and the rover stops on its own if no command
  arrives for one second, so a dropped connection cannot leave it running.

The app takes manual control as soon as it connects. You can hand control back to the
rover from the app's mode selector.

## Hardware

| Qty | Part | Role |
| --- | --- | --- |
| 1 | ESP32 DevKit V1 | Control, Wi-Fi, sensor and motor signals |
| 2 | TB6612FNG motor driver | One per side, each driving two motors |
| 4 | DC geared motor with wheel | Differential drive |
| 1 | LM2596S buck converter | Regulates the battery supply down to 5 V |
| 1 | SG90 servo | Sweeps the ultrasonic sensor |
| 1 | HC-SR04 ultrasonic sensor | Distance measurement |
| 2 | Resistors, 2 kΩ and 1.5 kΩ | Voltage divider on the sensor's Echo line |
| 4 | 18650 cells, wired in series | Power |
| 1 | Wooden chassis plate | Carries everything; cut by hand from a single sheet |

## Electrical system

### Power

The LM2596S buck converter sits between the battery and everything else, and provides the
regulated 5 V rail the rover runs on. The battery is four 18650 cells in series.

| Load | Supply |
| --- | --- |
| ESP32 | 5 V rail, through its `VIN` pin |
| Motor drivers, motor supply (`VM`) | 5 V rail |
| Motor drivers, logic supply (`VCC`) | The ESP32 board's 3.3 V pin |
| SG90 servo | 5 V rail |
| HC-SR04 | 5 V rail |

The ESP32, both motor drivers, the servo and the ultrasonic sensor all share a common
ground.

### Motor drivers

Each TB6612FNG drives the two motors on one side of the rover. The direction pins are
separate for every motor. The speed and standby pins are shared: both drivers' `PWMA`
pins go to one ESP32 pin, both `PWMB` pins to another, and both `STBY` pins to a third.

| ESP32 pin | Connects to |
| --- | --- |
| GPIO 19 | Right driver, motor A, `IN1` |
| GPIO 21 | Right driver, motor A, `IN2` |
| GPIO 22 | Right driver, motor B, `IN1` |
| GPIO 23 | Right driver, motor B, `IN2` |
| GPIO 32 | Left driver, motor A, `IN1` |
| GPIO 33 | Left driver, motor A, `IN2` |
| GPIO 25 | Left driver, motor B, `IN1` |
| GPIO 26 | Left driver, motor B, `IN2` |
| GPIO 18 | `PWMA` on both drivers |
| GPIO 5 | `PWMB` on both drivers |
| GPIO 4 | `STBY` on both drivers |

The firmware holds the PWM pins high, so the motors always run at full speed. Speed
control was left out on purpose.

### Servo and ultrasonic sensor

| ESP32 pin | Connects to |
| --- | --- |
| GPIO 15 | SG90 signal |
| GPIO 13 | HC-SR04 `TRIG` |
| GPIO 34 | HC-SR04 `ECHO`, through the voltage divider |

The HC-SR04 runs from 5 V, but ESP32 inputs work at 3.3 V. The Echo line therefore passes
through a voltage divider made of the two resistors in series: one end of the 1.5 kΩ
resistor goes to Echo, one end of the 2 kΩ resistor goes to ground, and GPIO 34 connects
to the point between them. A 5 V Echo pulse arrives at the ESP32 as about 2.85 V.

### Power stability

During development the ESP32 reset intermittently when the rover ran from a two-cell
(2S) battery. The cause was not isolated. Voltage dips or current spikes from the loads,
the motors in particular, are the likely candidates. Moving to four cells in series
stopped the resets. Treat this as an observed problem and a workaround that worked,
not a confirmed diagnosis.

## Firmware

The sketch is written for the Arduino IDE.

1. Install the ESP32 board package and select **ESP32 DevKit V1**.
2. Install these libraries: **ESPAsyncWebServer**, **AsyncTCP** and **ESP32Servo**.
3. Open `firmware/b-0-1.ino` and upload it.

On power-up the rover creates a Wi-Fi network named `B-ROVER-0` (the password is set at
the top of the sketch) and listens at `192.168.4.1`.

### HTTP API

| Request | Purpose | Reply |
| --- | --- | --- |
| `GET /check-connection` | Confirms the rover is reachable | `{"success":"Rover connected successfully"}` |
| `GET /switch-to-manual` | Enters manual mode | `{"status":"switched to manual mode successfully"}` |
| `GET /switch-to-automatic` | Returns to automatic mode | `{"status":"switched back to automatic mode successfully"}` |
| `POST /api/data` | Sends a drive command | `{"status":"success"}` |

Drive commands are sent as a form field named `plain`, with the value `forward`,
`backward`, `left`, `right` or `stop`.

### Settings worth knowing

| Setting | Value | Meaning |
| --- | --- | --- |
| `safeDistance` | 15 cm | Anything closer than this counts as an obstacle |
| `COMMAND_TIMEOUT` | 1000 ms | Manual-mode watchdog: stop if no command arrives in this time |
| Scan positions | 90°, 10°, 170° | Servo angles for the front and the two side readings |

## Mobile app

The controller is an Android app built with Expo and React Native.

1. Power on the rover and join the `B-ROVER-0` network on your phone.
2. Open the app and tap **Connect to B-0-1**. The rover switches to manual mode.
3. Hold a direction to drive and release to stop. Use the mode selector to hand control
   back to the rover.

The app checks the connection every two seconds and shows the rover as offline if it
stops answering. Build and development instructions are in
[`B-0-1 mobile app/README.md`](B-0-1%20mobile%20app/README.md).

## CAD files

The body was modelled in Autodesk Inventor. The chassis itself is a single wooden plate,
cut out by hand.

- `chassis.ipt`, `container.ipt`, `hc-sr04 mount.ipt`, `Part7.ipt`: the rover's own parts.
- `Assembly1.iam`: the full assembly.
- `Robot Car Gear Motor/`, `SG-90/`, `HC-SR04_UltraSonic Sensor.step`: models of the
  off-the-shelf components, used for fit in the assembly.

## Known limitations

This is a first version, and a few things are deliberately simple:

- **Manual takes over at the end of a cycle.** When you switch to manual while the rover
  is driving itself, it finishes its current scan or run to the next obstacle first.
  The app's controls and Stop button do nothing until then.
- **A sensor timeout counts as an obstacle.** If the ultrasonic sensor hears no echo, the
  firmware reads the distance as zero and treats the way as blocked.
- **Fixed speed.** The motors run at full speed with no speed control.
- **Timed turns.** Turns run for a fixed time, so the angle varies with the surface and
  the battery level.
- **No access control.** Anyone on the rover's Wi-Fi network can send it commands.

## Credits

Designed, built and programmed by Kolawole Bilaal: the electronics, the firmware, the CAD
and the mobile app.

[Claude](https://claude.com/claude-code), Anthropic's AI assistant, contributed to the
mobile app (connection monitoring, the interface redesign and the app icon), reviewed the
firmware, and helped write this documentation.
