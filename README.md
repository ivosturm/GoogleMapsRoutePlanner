## GoogleMapsRoutePlanner
Add a route planner based on Google Maps webservices on your webpage to quickly get the best route including multiple waypoints, alternative routes and travelmodes. See the demo project for a correct implementation.

See all features in action here: https://googlemapsrouteplanner-sandbox.mxapps.io/

This widget uses React / TypeScript and the new pluggable widgets API. Additional features:

## Features
* Get distance and direction for a given route
* Based on either arrival time or departure time
* Select to get alternative routes, which can be chosen from a modal popup
* Make markers draggable, updating route directly
* SearchBox option to being able to zoom so specific region

## Usage
* API Key:
	* Configure a valid Google Maps API key in every widget instance.
	* Enable billing, the Maps JavaScript API and the Routes API for the project. Routes API usage is billed according to Google Maps Platform pricing.

* Map ID: Configure a Google Maps Map ID for advanced route markers. If omitted, the widget uses `DEMO_MAP_ID` for testing.
* When **Draggable** is enabled, dragging a route marker recalculates the route. The route line itself is not draggable. Use **Herstel route** to restore the original locations. Google does not return alternative routes when intermediate waypoints are present.

* Add the Google Maps Route Planner widget to your page, see screenshots for Settings in Studio Pro or even better download the demo project available here: 

* At least configure all attributes in the Data source tab

## Demo project
https://googlemapsrouteplanner-sandbox.mxapps.io/

## Issues, suggestions and feature requests
None known as of now.

## Development and contribution
Thanks to the team maintaining the React Google Maps API library, see https://www.npmjs.com/package/@vis.gl/react-google-maps
