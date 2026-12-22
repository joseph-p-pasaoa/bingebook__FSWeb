/*
JOSEPH P. PASAOA
OMDB Route Handlers | Bingebook (a full-stack binge-facilitating app)
*/


/* MODULE INITS */
const express = require('express');
  const router = express.Router();
const axios = require('axios');

const handleError = require('../helpers/handleError');
const processInput = require('../helpers/processInput');

// set API_OMDB_KEY in server/.env for local use, or in the host's settings
const askOmdb = (params) => {
  const apikey = process.env.API_OMDB_KEY;
  if (!apikey) {
    throw new Error("503__error: the OMDb API key is not set on the server");
  }
  return axios.get('https://www.omdbapi.com/', { params: { apikey, ...params } });
}


/* MIDDLEWARE */
const getApiSearch = async (req, res, next) => {
  let results = null;
  try {
    const terms = processInput(req.query.terms, "hardVarchar60", "search query");
    const response = await askOmdb({ s: terms });
    if (response.data.Response && response.data.Response === "False") {
      results = [];
    } else {
      results = response.data.Search;
    }
  res.status(200);
  res.json({
      status: "success",
      message: "api search results retrieved",
      payload: results
  });
  } catch (err) {
    handleError(err, req, res, next);
  }
}

// get full data on one specific show
const getApiShow = async (req, res, next) => {
  try {
    const imdbId = processInput(req.params.imdbid, "imdbId", "imdb id");
    const response = await askOmdb({ i: imdbId });
    res.status(200);
    res.json({
        status: "success",
        message: "api show info retrieved",
        payload: response.data
    });
  } catch (err) {
    handleError(err, req, res, next);
  }
}


/* ROUTE HANDLERS */
router.get("/search", getApiSearch);
router.get("/:imdbid", getApiShow);


module.exports = router;
